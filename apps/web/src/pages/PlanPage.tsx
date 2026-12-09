import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { PlanResult, ProjectDetail, Worker } from '@pixelops/shared';
import { useAllProjectDetails, usePlan, useWorkers } from '../api.ts';
import { Gantt, type GanttRow } from '../ui/Gantt.tsx';
import { Button, Notice, Panel } from '../ui/Pixel.tsx';
import { PixelAvatar } from '../ui/PixelAvatar.tsx';
import l from '../ui/layout.module.css';

type View = 'project' | 'worker';
const PROJECT_COLORS = ['sky', 'lime', 'gold', 'orange', 'ice', 'plum', 'green', 'red'];

const fmt = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export function PlanPage() {
  const plan = usePlan();
  const details = useAllProjectDetails();
  const workers = useWorkers();
  const [view, setView] = useState<View>('project');

  const rows = useMemo(() => {
    if (!plan.data || !details.data || !workers.data) return null;
    return view === 'project'
      ? rowsByProject(plan.data, details.data, workers.data)
      : rowsByWorker(plan.data, details.data, workers.data);
  }, [plan.data, details.data, workers.data, view]);

  const loading = plan.isLoading || details.isLoading || workers.isLoading;
  const empty = details.data?.every((p) => p.tasks.length === 0);

  return (
    <>
      <div className={l.pageHeader}>
        <h1>Planificación</h1>
        <div className={l.row}>
          <Button
            size="small"
            variant={view === 'project' ? 'primary' : 'secondary'}
            aria-pressed={view === 'project'}
            onClick={() => setView('project')}
          >
            Por proyecto
          </Button>
          <Button
            size="small"
            variant={view === 'worker' ? 'primary' : 'secondary'}
            aria-pressed={view === 'worker'}
            onClick={() => setView('worker')}
          >
            Por persona
          </Button>
          <Button variant="success" onClick={() => plan.refetch()} disabled={plan.isFetching}>
            {plan.isFetching ? 'Planificando…' : '▶ Planificar'}
          </Button>
        </div>
      </div>

      {loading && <p className={l.muted}>Calculando…</p>}
      {plan.isError && (
        <Notice severity="error">No se pudo planificar: {plan.error.message}</Notice>
      )}

      {empty && (
        <Notice severity="info">
          No hay tareas que planificar. Crea un <Link to="/proyectos">proyecto</Link> con tareas y
          vuelve aquí.
        </Notice>
      )}

      {plan.data && details.data && rows && !empty && (
        <div className={l.stack}>
          <Summary plan={plan.data} projects={details.data} />
          <Panel title={`Gantt · desde el ${fmt(plan.data.from)}`}>
            <Gantt from={plan.data.from} rows={rows} />
            <p className={l.muted} style={{ marginTop: 12 }}>
              {view === 'project'
                ? 'Cada barra es una tarea, del color de la persona asignada. ◆ = hito (oro: a tiempo, rojo: tarde).'
                : 'Cada fila es una persona; las barras son sus tareas, del color de su proyecto.'}{' '}
              Pasa el ratón por encima para ver detalles.
            </p>
          </Panel>
        </div>
      )}
    </>
  );
}

function Summary({ plan, projects }: { plan: PlanResult; projects: ProjectDetail[] }) {
  const msName = (id: number) =>
    projects.flatMap((p) => p.milestones).find((m) => m.id === id)?.name ?? '?';
  const projName = (id: number) => projects.find((p) => p.id === id)?.name ?? '?';
  const others = plan.warnings.filter(
    (w) => w.kind !== 'milestone_late' && w.kind !== 'milestone_unknown',
  );

  return (
    <div className={l.split}>
      <Panel title="Hitos">
        <div className={l.stack}>
          {plan.milestones.length === 0 && <p className={l.muted}>No hay hitos definidos.</p>}
          {plan.milestones.map((m) =>
            m.expectedDate === null ? (
              <Notice key={m.milestoneId} severity="error">
                <strong>{msName(m.milestoneId)}</strong> · {projName(m.projectId)}
                <br />
                <span className={l.small}>
                  Límite {fmt(m.dueDate)} · no se puede calcular: hay tareas sin planificar
                </span>
              </Notice>
            ) : m.lateDays > 0 ? (
              <Notice key={m.milestoneId} severity="error">
                <strong>{msName(m.milestoneId)}</strong> · {projName(m.projectId)}
                <br />
                <span className={l.small}>
                  Límite {fmt(m.dueDate)} · previsto {fmt(m.expectedDate)} · {m.lateDays}{' '}
                  {m.lateDays === 1 ? 'día' : 'días'} tarde
                </span>
              </Notice>
            ) : (
              <Notice key={m.milestoneId} severity="ok">
                <strong>{msName(m.milestoneId)}</strong> · {projName(m.projectId)}
                <br />
                <span className={l.small}>
                  Límite {fmt(m.dueDate)} · previsto {fmt(m.expectedDate)}
                </span>
              </Notice>
            ),
          )}
        </div>
      </Panel>
      <Panel title="Avisos">
        <div className={l.stack}>
          {others.length === 0 && <Notice severity="ok">Sin avisos.</Notice>}
          {others.map((w, i) => (
            <Notice key={i} severity={w.severity}>
              {w.message}
            </Notice>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function rowsByProject(plan: PlanResult, projects: ProjectDetail[], workers: Worker[]): GanttRow[] {
  const byTask = new Map(plan.schedule.map((s) => [s.taskId, s]));
  const worker = new Map(workers.map((w) => [w.id, w]));
  const rows: GanttRow[] = [];
  const sorted = [...projects].sort((a, b) => b.priority - a.priority || a.id - b.id);

  for (const p of sorted) {
    rows.push({
      kind: 'group',
      key: `p${p.id}`,
      label: p.name,
      sub: `Prioridad ${p.priority}${p.client ? ` · ${p.client}` : ''}`,
      markers: p.milestones.map((m) => {
        const st = plan.milestones.find((x) => x.milestoneId === m.id);
        return {
          key: `m${m.id}`,
          date: m.dueDate,
          label: m.name,
          state: !st || st.expectedDate === null ? 'unknown' : st.lateDays > 0 ? 'late' : 'ok',
          expected: st?.expectedDate,
        };
      }),
    });
    const tasks = [...p.tasks].sort((a, b) => {
      const sa = byTask.get(a.id)?.start ?? '9999';
      const sb = byTask.get(b.id)?.start ?? '9999';
      return sa.localeCompare(sb) || a.id - b.id;
    });
    for (const t of tasks) {
      const st = byTask.get(t.id);
      const w = st ? worker.get(st.workerId) : undefined;
      rows.push({
        kind: 'item',
        key: `t${t.id}`,
        label: t.name,
        sub: w ? `${w.name} · ${t.effortHours} h` : `${t.effortHours} h`,
        icon: w ? (
          <PixelAvatar avatar={w.avatar} color={w.color} size={26} title={w.name} />
        ) : undefined,
        bars:
          st && w
            ? [
                {
                  key: `b${t.id}`,
                  start: st.start,
                  end: st.end,
                  color: w.color,
                  label: w.name,
                  title: `${t.name}\n${w.name} · ${t.effortHours} h\n${fmt(st.start)} → ${fmt(st.end)}`,
                },
              ]
            : [],
        missing: st ? undefined : 'Sin planificar · revisa los avisos',
      });
    }
  }
  return rows;
}

function rowsByWorker(plan: PlanResult, projects: ProjectDetail[], workers: Worker[]): GanttRow[] {
  const task = new Map(projects.flatMap((p) => p.tasks).map((t) => [t.id, t]));
  const project = new Map(projects.map((p) => [p.id, p]));
  const color = new Map(projects.map((p, i) => [p.id, PROJECT_COLORS[i % PROJECT_COLORS.length]!]));

  return workers.map((w) => {
    const mine = plan.schedule.filter((s) => s.workerId === w.id);
    const hours = mine.reduce((a, s) => a + s.days.reduce((b, d) => b + d.hours, 0), 0);
    return {
      kind: 'item' as const,
      key: `w${w.id}`,
      label: w.name,
      icon: <PixelAvatar avatar={w.avatar} color={w.color} size={30} />,
      sub: mine.length
        ? `${mine.length} ${mine.length === 1 ? 'tarea' : 'tareas'} · ${Math.round(hours)} h`
        : 'Sin tareas',
      bars: mine.map((s) => {
        const t = task.get(s.taskId)!;
        const p = project.get(s.projectId)!;
        return {
          key: `b${s.taskId}`,
          start: s.start,
          end: s.end,
          color: color.get(s.projectId)!,
          label: t.name,
          title: `${t.name} (${p.name})\n${t.effortHours} h\n${fmt(s.start)} → ${fmt(s.end)}`,
        };
      }),
    };
  });
}
