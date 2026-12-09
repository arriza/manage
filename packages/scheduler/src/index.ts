/**
 * Planning engine. Pure and deterministic: no I/O, no React, no database.
 * See CLAUDE.md ("Motor de planificación") for the rules implemented here.
 */
import { addDays, format, isWeekend, parseISO } from 'date-fns';
import type {
  IsoDate,
  Milestone,
  MilestoneStatus,
  PlanResult,
  PlanWarning,
  Project,
  ScheduledDay,
  ScheduledTask,
  Skill,
  Task,
  Worker,
} from '@pixelops/shared';

export interface PlanInput {
  /** First day that can be planned (usually today). */
  from: IsoDate;
  holidays?: readonly IsoDate[];
  skills: readonly Skill[];
  workers: readonly Worker[];
  projects: readonly Project[];
  tasks: readonly Task[];
  milestones: readonly Milestone[];
}

const EPS = 1e-6;
/** Safety limit: a task that cannot finish within this many days is considered unschedulable. */
const MAX_DAYS = 3 * 366;
const NO_DEADLINE = '9999-12-31';
/** Nominal productive hours per day, used only to estimate durations for ordering. */
const NOMINAL_DAY = 6.4;

// ---------- Calendar helpers ----------

const iso = (d: Date): IsoDate => format(d, 'yyyy-MM-dd');
export const addIsoDays = (date: IsoDate, n: number): IsoDate => iso(addDays(parseISO(date), n));

export function isWorkingDay(date: IsoDate, holidays: ReadonlySet<IsoDate>): boolean {
  return !isWeekend(parseISO(date)) && !holidays.has(date);
}

/** Same day if it is a working day, otherwise the next working day. */
export function nextWorkingDay(date: IsoDate, holidays: ReadonlySet<IsoDate>): IsoDate {
  let d = date;
  while (!isWorkingDay(d, holidays)) d = addIsoDays(d, 1);
  return d;
}

/** Working days (Mon–Fri) between two dates, inclusive, skipping the given holidays. */
export function workingDays(
  from: IsoDate,
  to: IsoDate,
  holidays: ReadonlySet<IsoDate> = new Set(),
): IsoDate[] {
  const result: IsoDate[] = [];
  for (let d = from; d <= to; d = addIsoDays(d, 1)) {
    if (isWorkingDay(d, holidays)) result.push(d);
  }
  return result;
}

/** Moves back `n` working days from `date`. */
function subtractWorkingDays(date: IsoDate, n: number, holidays: ReadonlySet<IsoDate>): IsoDate {
  let d = date;
  let left = n;
  while (left > 0) {
    d = addIsoDays(d, -1);
    if (isWorkingDay(d, holidays)) left--;
  }
  return d;
}

const maxDate = (a: IsoDate, b: IsoDate) => (a > b ? a : b);
const minDate = (a: IsoDate, b: IsoDate) => (a < b ? a : b);

// ---------- Engine ----------

export function plan(input: PlanInput): PlanResult {
  const holidays = new Set(input.holidays ?? []);
  const warnings: PlanWarning[] = [];

  const projectById = new Map(input.projects.map((p) => [p.id, p]));
  const skillName = (id: number) => input.skills.find((s) => s.id === id)?.name ?? `#${id}`;
  const tasks = input.tasks.filter((t) => projectById.has(t.projectId));
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  // Dependencies limited to existing tasks of the same project.
  const deps = new Map<number, number[]>(
    tasks.map((t) => [
      t.id,
      t.dependsOn.filter((d) => d !== t.id && taskById.get(d)?.projectId === t.projectId),
    ]),
  );
  const dependents = new Map<number, number[]>(tasks.map((t) => [t.id, []]));
  for (const t of tasks) for (const d of deps.get(t.id)!) dependents.get(d)!.push(t.id);

  // Topological order (Kahn). Tasks left out are in a cycle.
  const indegree = new Map(tasks.map((t) => [t.id, deps.get(t.id)!.length]));
  const topo: number[] = [];
  const queue = tasks.filter((t) => indegree.get(t.id) === 0).map((t) => t.id);
  while (queue.length) {
    const id = queue.shift()!;
    topo.push(id);
    for (const n of dependents.get(id)!) {
      indegree.set(n, indegree.get(n)! - 1);
      if (indegree.get(n) === 0) queue.push(n);
    }
  }
  const inCycle = new Set(tasks.filter((t) => !topo.includes(t.id)).map((t) => t.id));
  for (const id of inCycle) {
    const t = taskById.get(id)!;
    warnings.push({
      kind: 'dependency_cycle',
      severity: 'error',
      projectId: t.projectId,
      taskId: id,
      message: `La tarea «${t.name}» forma parte de un ciclo de dependencias y no se puede planificar.`,
    });
  }

  // Latest finish per task: milestones propagated backwards through dependencies.
  const deadline = new Map<number, IsoDate>(tasks.map((t) => [t.id, NO_DEADLINE]));
  for (const m of input.milestones) {
    for (const tid of m.taskIds) {
      if (deadline.has(tid)) deadline.set(tid, minDate(deadline.get(tid)!, m.dueDate));
    }
  }
  for (const id of [...topo].reverse()) {
    const own = deadline.get(id)!;
    if (own === NO_DEADLINE) continue;
    const est = Math.ceil(taskById.get(id)!.effortHours / NOMINAL_DAY);
    const latestStart = subtractWorkingDays(own, est, holidays);
    for (const d of deps.get(id)!) deadline.set(d, minDate(deadline.get(d)!, latestStart));
  }

  // Worker load: workerId -> date -> hours already assigned.
  const load = new Map<number, Map<IsoDate, number>>(input.workers.map((w) => [w.id, new Map()]));
  const capacity = (w: Worker) => (w.weeklyHours / 5) * w.focus;
  const totalLoad = (wid: number) => [...load.get(wid)!.values()].reduce((a, b) => a + b, 0);

  function simulate(w: Worker, effort: number, start: IsoDate): ScheduledDay[] | null {
    const cap = capacity(w);
    const used = load.get(w.id)!;
    const days: ScheduledDay[] = [];
    let remaining = effort;
    let d = start;
    for (let i = 0; i < MAX_DAYS && remaining > EPS; i++, d = addIsoDays(d, 1)) {
      if (!isWorkingDay(d, holidays)) continue;
      const free = cap - (used.get(d) ?? 0);
      if (free <= EPS) continue;
      const h = Math.min(free, remaining);
      days.push({ date: d, hours: round2(h) });
      remaining -= h;
    }
    return remaining > EPS ? null : days;
  }

  const schedule = new Map<number, ScheduledTask>();
  const failed = new Set<number>(inCycle);
  const pending = new Set(topo);

  const sortKey = (t: Task) => {
    const p = projectById.get(t.projectId)!;
    return [-p.priority, deadline.get(t.id)!, p.startDate, p.id, t.id] as const;
  };
  const compare = (a: Task, b: Task) => {
    const ka = sortKey(a);
    const kb = sortKey(b);
    for (let i = 0; i < ka.length; i++) {
      if (ka[i]! < kb[i]!) return -1;
      if (ka[i]! > kb[i]!) return 1;
    }
    return 0;
  };

  while (pending.size) {
    const ready = [...pending]
      .map((id) => taskById.get(id)!)
      .filter((t) => deps.get(t.id)!.every((d) => schedule.has(d) || failed.has(d)));
    if (!ready.length) break; // cannot happen after cycle removal, but keeps the loop safe
    ready.sort(compare);
    const task = ready[0]!;
    pending.delete(task.id);
    const project = projectById.get(task.projectId)!;

    const blockedBy = deps.get(task.id)!.filter((d) => failed.has(d));
    if (blockedBy.length) {
      failed.add(task.id);
      warnings.push({
        kind: 'blocked',
        severity: 'warning',
        projectId: task.projectId,
        taskId: task.id,
        message: `«${task.name}» no se puede planificar porque depende de tareas sin planificar (${blockedBy
          .map((d) => `«${taskById.get(d)!.name}»`)
          .join(', ')}).`,
      });
      continue;
    }

    let earliest = maxDate(input.from, project.startDate);
    for (const d of deps.get(task.id)!) {
      earliest = maxDate(earliest, addIsoDays(schedule.get(d)!.end, 1));
    }
    earliest = nextWorkingDay(earliest, holidays);

    const candidates = input.workers.filter((w) =>
      w.skills.some((s) => s.skillId === task.skillId && s.level >= task.minLevel),
    );
    let best: { w: Worker; days: ScheduledDay[]; surplus: number; load: number } | null = null;
    for (const w of candidates) {
      const days = simulate(w, task.effortHours, earliest);
      if (!days) continue;
      const level = w.skills.find((s) => s.skillId === task.skillId)!.level;
      const option = { w, days, surplus: level - task.minLevel, load: totalLoad(w.id) };
      if (!best || isBetter(option, best)) best = option;
    }

    if (!best) {
      failed.add(task.id);
      warnings.push({
        kind: 'no_candidate',
        severity: 'error',
        projectId: task.projectId,
        taskId: task.id,
        skillId: task.skillId,
        message: `Nadie puede hacer «${task.name}»: hace falta ${skillName(task.skillId)} nivel ${task.minLevel} o superior.`,
      });
      continue;
    }

    const used = load.get(best.w.id)!;
    for (const day of best.days) used.set(day.date, (used.get(day.date) ?? 0) + day.hours);
    schedule.set(task.id, {
      taskId: task.id,
      projectId: task.projectId,
      workerId: best.w.id,
      start: best.days[0]!.date,
      end: best.days[best.days.length - 1]!.date,
      days: best.days,
    });
  }

  // Milestones.
  const milestones: MilestoneStatus[] = [];
  for (const m of input.milestones) {
    if (!projectById.has(m.projectId)) continue;
    const ids = m.taskIds.filter((id) => taskById.has(id));
    const unscheduled = ids.filter((id) => !schedule.has(id));
    if (unscheduled.length) {
      milestones.push({
        milestoneId: m.id,
        projectId: m.projectId,
        dueDate: m.dueDate,
        expectedDate: null,
        lateDays: 0,
      });
      warnings.push({
        kind: 'milestone_unknown',
        severity: 'error',
        projectId: m.projectId,
        milestoneId: m.id,
        message: `No se puede saber si «${m.name}» llega a tiempo: hay tareas sin planificar.`,
      });
      continue;
    }
    const expected = ids.length ? ids.map((id) => schedule.get(id)!.end).reduce(maxDate) : null;
    const lateDays =
      expected && expected > m.dueDate
        ? workingDays(addIsoDays(m.dueDate, 1), expected, holidays).length
        : 0;
    milestones.push({
      milestoneId: m.id,
      projectId: m.projectId,
      dueDate: m.dueDate,
      expectedDate: expected,
      lateDays,
    });
    if (lateDays > 0) {
      warnings.push({
        kind: 'milestone_late',
        severity: 'error',
        projectId: m.projectId,
        milestoneId: m.id,
        message: `«${m.name}» (${projectById.get(m.projectId)!.name}) llega ${lateDays} ${
          lateDays === 1 ? 'día laborable' : 'días laborables'
        } tarde: previsto el ${esDate(expected!)}, límite el ${esDate(m.dueDate)}.`,
      });
    }
  }

  // Bottlenecks: a skill needed in several projects that only one person can cover.
  const bySkill = new Map<number, Task[]>();
  for (const t of tasks) bySkill.set(t.skillId, [...(bySkill.get(t.skillId) ?? []), t]);
  for (const [skillId, list] of [...bySkill].sort((a, b) => a[0] - b[0])) {
    const projects = new Set(list.map((t) => t.projectId));
    if (projects.size < 2) continue;
    const minLevel = Math.min(...list.map((t) => t.minLevel));
    const qualified = input.workers.filter((w) =>
      w.skills.some((s) => s.skillId === skillId && s.level >= minLevel),
    );
    if (qualified.length === 1) {
      warnings.push({
        kind: 'bottleneck',
        severity: 'warning',
        skillId,
        workerId: qualified[0]!.id,
        message: `Cuello de botella: solo ${qualified[0]!.name} cubre ${skillName(skillId)} y se necesita en ${projects.size} proyectos.`,
      });
    }
  }

  const severityRank = { error: 0, warning: 1, info: 2 } as const;
  warnings.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  return {
    from: input.from,
    schedule: topo.filter((id) => schedule.has(id)).map((id) => schedule.get(id)!),
    milestones,
    warnings,
  };
}

function isBetter(
  a: { days: ScheduledDay[]; surplus: number; load: number; w: Worker },
  b: { days: ScheduledDay[]; surplus: number; load: number; w: Worker },
): boolean {
  const ea = a.days[a.days.length - 1]!.date;
  const eb = b.days[b.days.length - 1]!.date;
  if (ea !== eb) return ea < eb; // finishes earlier
  if (a.surplus !== b.surplus) return a.surplus < b.surplus; // keep experts free
  if (Math.abs(a.load - b.load) > EPS) return a.load < b.load; // less loaded
  return a.w.id < b.w.id;
}

/** YYYY-MM-DD → DD/MM/YYYY for user-facing messages. */
const esDate = (d: IsoDate) => d.split('-').reverse().join('/');

const round2 = (n: number) => Math.round(n * 100) / 100;
