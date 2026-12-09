import { describe, expect, it } from 'vitest';
import { plan } from '../src/index.ts';
import { MONDAY, input, milestone, project, task, worker } from './fixtures/build.ts';

describe('plan', () => {
  it('sin tareas devuelve un plan vacío', () => {
    const r = plan(input({}));
    expect(r.schedule).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it('encadena dependencias: cada tarea empieza el día laborable siguiente', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [
          task(1, 1, 16, 1),
          task(2, 1, 8, 1, { dependsOn: [1] }),
          task(3, 1, 8, 1, { dependsOn: [2] }),
        ],
      }),
    );
    const byId = Object.fromEntries(r.schedule.map((s) => [s.taskId, s]));
    expect(byId[1]).toMatchObject({ start: '2027-01-04', end: '2027-01-05' });
    expect(byId[2]).toMatchObject({ start: '2027-01-06', end: '2027-01-06' });
    expect(byId[3]).toMatchObject({ start: '2027-01-07', end: '2027-01-07' });
  });

  it('salta el fin de semana y respeta la capacidad diaria con el factor de foco', () => {
    // 40 h × 0.5 = 4 h/día; 24 h → 6 días laborables: lun–vie + lun
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 }, { focus: 0.5 })],
        projects: [project(1)],
        tasks: [task(1, 1, 24, 1)],
      }),
    );
    expect(r.schedule[0]).toMatchObject({ start: MONDAY, end: '2027-01-11' });
    expect(r.schedule[0]!.days.every((d) => d.hours === 4)).toBe(true);
  });

  it('salta festivos', () => {
    const r = plan(
      input({
        holidays: ['2027-01-06'],
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 24, 1)],
      }),
    );
    expect(r.schedule[0]!.days.map((d) => d.date)).toEqual([
      '2027-01-04',
      '2027-01-05',
      '2027-01-07',
    ]);
  });

  it('reparte en paralelo entre personas cualificadas', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 }), worker(2, 'Luis', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 8, 1), task(2, 1, 8, 1)],
      }),
    );
    expect(new Set(r.schedule.map((s) => s.workerId))).toEqual(new Set([1, 2]));
    expect(r.schedule.every((s) => s.start === MONDAY)).toBe(true);
  });

  it('respeta el nivel mínimo y reserva a los expertos', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Experta', { 1: 5 }), worker(2, 'Junior', { 1: 2 })],
        projects: [project(1)],
        tasks: [task(1, 1, 8, 1, { minLevel: 2 }), task(2, 1, 8, 1, { minLevel: 4 })],
      }),
    );
    const byId = Object.fromEntries(r.schedule.map((s) => [s.taskId, s.workerId]));
    expect(byId[2]).toBe(1); // only the expert qualifies
    expect(byId[1]).toBe(2); // junior takes the easy one
  });

  it('dos proyectos compiten por la misma persona: gana la prioridad alta', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1, { priority: 2 }), project(2, { priority: 5 })],
        tasks: [task(1, 1, 8, 1), task(2, 2, 8, 1)],
      }),
    );
    const byId = Object.fromEntries(r.schedule.map((s) => [s.taskId, s]));
    expect(byId[2]!.start).toBe('2027-01-04');
    expect(byId[1]!.start).toBe('2027-01-05');
  });

  it('no empieza antes de la fecha de inicio del proyecto', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1, { startDate: '2027-01-09' })], // sábado
        tasks: [task(1, 1, 8, 1)],
      }),
    );
    expect(r.schedule[0]!.start).toBe('2027-01-11');
  });

  it('avisa si nadie tiene la habilidad y bloquea las dependientes', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 8, 3), task(2, 1, 8, 1, { dependsOn: [1] })],
        milestones: [milestone(1, 1, '2027-01-29', [2])],
      }),
    );
    expect(r.schedule).toEqual([]);
    expect(r.warnings.map((w) => w.kind).sort()).toEqual([
      'blocked',
      'milestone_unknown',
      'no_candidate',
    ]);
  });

  it('avisa de un hito imposible con los días de retraso', () => {
    // 40 h with one person = 5 days (Mon–Fri); deadline Wednesday → 2 days late
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 40, 1)],
        milestones: [milestone(1, 1, '2027-01-06', [1])],
      }),
    );
    expect(r.milestones[0]).toMatchObject({ expectedDate: '2027-01-08', lateDays: 2 });
    expect(r.warnings[0]).toMatchObject({ kind: 'milestone_late', milestoneId: 1 });
  });

  it('prioriza lo que lleva a un hito más cercano', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 8, 1), task(2, 1, 8, 1)],
        milestones: [milestone(1, 1, '2027-01-04', [2])],
      }),
    );
    const byId = Object.fromEntries(r.schedule.map((s) => [s.taskId, s]));
    expect(byId[2]!.start).toBe('2027-01-04');
    expect(r.milestones[0]!.lateDays).toBe(0);
  });

  it('detecta ciclos de dependencias', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Ana', { 1: 3 })],
        projects: [project(1)],
        tasks: [task(1, 1, 8, 1, { dependsOn: [2] }), task(2, 1, 8, 1, { dependsOn: [1] })],
      }),
    );
    expect(r.warnings.filter((w) => w.kind === 'dependency_cycle')).toHaveLength(2);
  });

  it('detecta cuellos de botella entre proyectos', () => {
    const r = plan(
      input({
        workers: [worker(1, 'Marta', { 3: 4 }), worker(2, 'Ana', { 1: 3 })],
        projects: [project(1), project(2)],
        tasks: [task(1, 1, 8, 3), task(2, 2, 8, 3)],
      }),
    );
    expect(r.warnings).toContainEqual(
      expect.objectContaining({ kind: 'bottleneck', workerId: 1, skillId: 3 }),
    );
  });

  it('es determinista', () => {
    const i = input({
      workers: [worker(1, 'Ana', { 1: 3, 2: 2 }), worker(2, 'Luis', { 2: 4 })],
      projects: [project(1), project(2, { priority: 4 })],
      tasks: [task(1, 1, 20, 1), task(2, 1, 12, 2, { dependsOn: [1] }), task(3, 2, 30, 2)],
    });
    expect(plan(i)).toEqual(plan(i));
  });
});
