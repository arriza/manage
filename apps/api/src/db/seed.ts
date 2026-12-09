import { addIsoDays, nextWorkingDay } from '@pixelops/scheduler';
import type { WorkerInput } from '@pixelops/shared';
import type { Db } from './client.ts';
import { milestones, projects, skills, tasks, workers } from './schema.ts';

const NO_HOLIDAYS = new Set<string>();

function addWorkingDays(date: string, n: number): string {
  let d = nextWorkingDay(date, NO_HOLIDAYS);
  for (let i = 0; i < n; i++) d = nextWorkingDay(addIsoDays(d, 1), NO_HOLIDAYS);
  return d;
}

/** Next Monday (or today if it is Monday). */
function nextMonday(today: string): string {
  let d = today;
  while (new Date(`${d}T12:00:00Z`).getUTCDay() !== 1) d = addIsoDays(d, 1);
  return d;
}

export function isEmpty(db: Db): boolean {
  return db.select().from(skills).all().length === 0;
}

export function clearAll(db: Db) {
  db.transaction((tx) => {
    tx.delete(milestones).run();
    tx.delete(tasks).run();
    tx.delete(projects).run();
    tx.delete(workers).run();
    tx.delete(skills).run();
  });
}

/** Loads demo data. Dates are relative to `today` so the demo always looks current. */
export function seedDemo(db: Db, today: string) {
  const base = nextMonday(today);

  db.transaction((tx) => {
    const sk = Object.fromEntries(
      ['Backend', 'Frontend', 'Diseño UI', 'QA', 'DevOps', 'Seguridad'].map((name) => [
        name,
        tx.insert(skills).values({ name }).returning().get().id,
      ]),
    ) as Record<string, number>;

    const people: WorkerInput[] = [
      {
        name: 'Ana',
        color: 'sky',
        avatar: { skin: 1, hair: 'long', hairColor: 0, accessory: 'glasses' },
        weeklyHours: 40,
        focus: 0.8,
        skills: [
          { skillId: sk.Backend!, level: 4 },
          { skillId: sk.DevOps!, level: 3 },
        ],
      },
      {
        name: 'Luis',
        color: 'lime',
        avatar: { skin: 2, hair: 'short', hairColor: 1, accessory: 'beard' },
        weeklyHours: 40,
        focus: 0.8,
        skills: [
          { skillId: sk.Frontend!, level: 4 },
          { skillId: sk['Diseño UI']!, level: 2 },
        ],
      },
      {
        name: 'Marta',
        color: 'gold',
        avatar: { skin: 0, hair: 'bun', hairColor: 3, accessory: 'none' },
        weeklyHours: 40,
        focus: 0.8,
        skills: [
          { skillId: sk['Diseño UI']!, level: 5 },
          { skillId: sk.Frontend!, level: 2 },
        ],
      },
      {
        name: 'Javi',
        color: 'orange',
        avatar: { skin: 3, hair: 'buzz', hairColor: 0, accessory: 'headphones' },
        weeklyHours: 40,
        focus: 0.8,
        skills: [
          { skillId: sk.Backend!, level: 2 },
          { skillId: sk.QA!, level: 4 },
        ],
      },
      {
        name: 'Sara',
        color: 'ice',
        avatar: { skin: 4, hair: 'curly', hairColor: 4, accessory: 'none' },
        weeklyHours: 30,
        focus: 0.8,
        skills: [
          { skillId: sk.Frontend!, level: 3 },
          { skillId: sk.Backend!, level: 3 },
        ],
      },
    ];
    for (const p of people) tx.insert(workers).values(p).run();

    const addProject = (name: string, client: string, priority: number) =>
      tx.insert(projects).values({ name, client, priority, startDate: base }).returning().get().id;
    const addTask = (
      projectId: number,
      name: string,
      skill: string,
      minLevel: number,
      effortHours: number,
      dependsOn: number[] = [],
    ) =>
      tx
        .insert(tasks)
        .values({ projectId, name, skillId: sk[skill]!, minLevel, effortHours, dependsOn })
        .returning()
        .get().id;

    const web = addProject('Web corporativa', 'Acme', 3);
    const t1 = addTask(web, 'Maquetas', 'Diseño UI', 3, 24);
    const t2 = addTask(web, 'Maquetación', 'Frontend', 3, 40, [t1]);
    const t3 = addTask(web, 'CMS y API', 'Backend', 3, 32);
    const t4 = addTask(web, 'Integración', 'Frontend', 2, 16, [t2, t3]);
    const t5 = addTask(web, 'Pruebas', 'QA', 3, 16, [t4]);
    tx.insert(milestones)
      .values({
        projectId: web,
        name: 'Entrega al cliente',
        dueDate: addWorkingDays(base, 25),
        taskIds: [t5],
      })
      .run();

    const app = addProject('App de reservas', 'Hotel Sol', 4);
    const a1 = addTask(app, 'Diseño de la app', 'Diseño UI', 4, 40);
    const a2 = addTask(app, 'API de reservas', 'Backend', 4, 64);
    const a3 = addTask(app, 'Pantallas', 'Frontend', 3, 56, [a1]);
    const a4 = addTask(app, 'Despliegue', 'DevOps', 3, 12, [a2]);
    const a5 = addTask(app, 'QA', 'QA', 3, 24, [a2, a3]);
    const a6 = addTask(app, 'Auditoría de seguridad', 'Seguridad', 3, 16, [a4]);
    tx.insert(milestones)
      .values({
        projectId: app,
        name: 'Beta',
        dueDate: addWorkingDays(base, 12),
        taskIds: [a2, a3],
      })
      .run();
    tx.insert(milestones)
      .values({
        projectId: app,
        name: 'Lanzamiento',
        dueDate: addWorkingDays(base, 30),
        taskIds: [a5, a6],
      })
      .run();
  });
}
