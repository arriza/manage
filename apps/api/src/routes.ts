import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import {
  IsoDateSchema,
  MilestoneInputSchema,
  ProjectInputSchema,
  SkillInputSchema,
  TaskInputSchema,
  WorkerInputSchema,
  type ProjectDetail,
} from '@pixelops/shared';
import { plan } from '@pixelops/scheduler';
import type { Db } from './db/client.ts';
import { milestones, projects, skills, tasks, workers } from './db/schema.ts';
import { todayMadrid } from './dates.ts';

const IdParams = z.object({ id: z.coerce.number().int().positive() });

export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const notFound = (what: string) => new HttpError(404, `${what} no encontrado`);

export function registerRoutes(app: FastifyInstance, db: Db) {
  // ---------- Skills ----------
  app.get('/api/skills', () => db.select().from(skills).orderBy(skills.name).all());

  app.post('/api/skills', (req, reply) => {
    const body = SkillInputSchema.parse(req.body);
    assertUniqueSkill(db, body.name);
    reply.code(201);
    return db.insert(skills).values(body).returning().get();
  });

  app.put('/api/skills/:id', (req) => {
    const { id } = IdParams.parse(req.params);
    const body = SkillInputSchema.parse(req.body);
    assertUniqueSkill(db, body.name, id);
    const row = db.update(skills).set(body).where(eq(skills.id, id)).returning().get();
    if (!row) throw notFound('Habilidad');
    return row;
  });

  app.delete('/api/skills/:id', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const usedByWorker = db
      .select()
      .from(workers)
      .all()
      .some((w) => w.skills.some((s) => s.skillId === id));
    const usedByTask = db.select().from(tasks).where(eq(tasks.skillId, id)).all().length > 0;
    if (usedByWorker || usedByTask) {
      throw new HttpError(
        409,
        'No se puede borrar: hay trabajadores o tareas que usan esta habilidad',
      );
    }
    db.delete(skills).where(eq(skills.id, id)).run();
    return reply.code(204).send();
  });

  // ---------- Workers ----------
  app.get('/api/workers', () => db.select().from(workers).orderBy(workers.name).all());

  app.post('/api/workers', (req, reply) => {
    const body = WorkerInputSchema.parse(req.body);
    assertSkillsExist(
      db,
      body.skills.map((s) => s.skillId),
    );
    reply.code(201);
    return db.insert(workers).values(body).returning().get();
  });

  app.put('/api/workers/:id', (req) => {
    const { id } = IdParams.parse(req.params);
    const body = WorkerInputSchema.parse(req.body);
    assertSkillsExist(
      db,
      body.skills.map((s) => s.skillId),
    );
    const row = db.update(workers).set(body).where(eq(workers.id, id)).returning().get();
    if (!row) throw notFound('Trabajador');
    return row;
  });

  app.delete('/api/workers/:id', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    db.delete(workers).where(eq(workers.id, id)).run();
    return reply.code(204).send();
  });

  // ---------- Projects ----------
  app.get('/api/projects', () => db.select().from(projects).orderBy(projects.id).all());

  app.get('/api/projects/:id', (req): ProjectDetail => {
    const { id } = IdParams.parse(req.params);
    const project = db.select().from(projects).where(eq(projects.id, id)).get();
    if (!project) throw notFound('Proyecto');
    return {
      ...project,
      tasks: db.select().from(tasks).where(eq(tasks.projectId, id)).orderBy(tasks.id).all(),
      milestones: db
        .select()
        .from(milestones)
        .where(eq(milestones.projectId, id))
        .orderBy(milestones.dueDate)
        .all(),
    };
  });

  app.post('/api/projects', (req, reply) => {
    const body = ProjectInputSchema.parse(req.body);
    reply.code(201);
    return db.insert(projects).values(body).returning().get();
  });

  app.put('/api/projects/:id', (req) => {
    const { id } = IdParams.parse(req.params);
    const body = ProjectInputSchema.parse(req.body);
    const row = db.update(projects).set(body).where(eq(projects.id, id)).returning().get();
    if (!row) throw notFound('Proyecto');
    return row;
  });

  app.delete('/api/projects/:id', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    db.delete(projects).where(eq(projects.id, id)).run();
    return reply.code(204).send();
  });

  // ---------- Tasks ----------
  app.post('/api/projects/:id/tasks', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = TaskInputSchema.parse(req.body);
    assertProject(db, id);
    assertSkillsExist(db, [body.skillId]);
    assertTasksInProject(db, id, body.dependsOn);
    reply.code(201);
    return db
      .insert(tasks)
      .values({ ...body, projectId: id })
      .returning()
      .get();
  });

  app.put('/api/tasks/:id', (req) => {
    const { id } = IdParams.parse(req.params);
    const body = TaskInputSchema.parse(req.body);
    const current = db.select().from(tasks).where(eq(tasks.id, id)).get();
    if (!current) throw notFound('Tarea');
    assertSkillsExist(db, [body.skillId]);
    assertTasksInProject(db, current.projectId, body.dependsOn);
    if (body.dependsOn.includes(id))
      throw new HttpError(400, 'Una tarea no puede depender de sí misma');
    return db.update(tasks).set(body).where(eq(tasks.id, id)).returning().get();
  });

  app.delete('/api/tasks/:id', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const current = db.select().from(tasks).where(eq(tasks.id, id)).get();
    if (current) {
      db.transaction((tx) => {
        for (const t of tx
          .select()
          .from(tasks)
          .where(eq(tasks.projectId, current.projectId))
          .all()) {
          if (t.dependsOn.includes(id)) {
            tx.update(tasks)
              .set({ dependsOn: t.dependsOn.filter((d) => d !== id) })
              .where(eq(tasks.id, t.id))
              .run();
          }
        }
        for (const m of tx
          .select()
          .from(milestones)
          .where(eq(milestones.projectId, current.projectId))
          .all()) {
          if (m.taskIds.includes(id)) {
            tx.update(milestones)
              .set({ taskIds: m.taskIds.filter((d) => d !== id) })
              .where(eq(milestones.id, m.id))
              .run();
          }
        }
        tx.delete(tasks).where(eq(tasks.id, id)).run();
      });
    }
    return reply.code(204).send();
  });

  // ---------- Milestones ----------
  app.post('/api/projects/:id/milestones', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = MilestoneInputSchema.parse(req.body);
    assertProject(db, id);
    assertTasksInProject(db, id, body.taskIds);
    reply.code(201);
    return db
      .insert(milestones)
      .values({ ...body, projectId: id })
      .returning()
      .get();
  });

  app.put('/api/milestones/:id', (req) => {
    const { id } = IdParams.parse(req.params);
    const body = MilestoneInputSchema.parse(req.body);
    const current = db.select().from(milestones).where(eq(milestones.id, id)).get();
    if (!current) throw notFound('Hito');
    assertTasksInProject(db, current.projectId, body.taskIds);
    return db.update(milestones).set(body).where(eq(milestones.id, id)).returning().get();
  });

  app.delete('/api/milestones/:id', (req, reply) => {
    const { id } = IdParams.parse(req.params);
    db.delete(milestones).where(eq(milestones.id, id)).run();
    return reply.code(204).send();
  });

  // ---------- Planning ----------
  app.get('/api/plan', (req) => {
    const { from } = z.object({ from: IsoDateSchema.optional() }).parse(req.query);
    return plan({
      from: from ?? todayMadrid(),
      skills: db.select().from(skills).all(),
      workers: db.select().from(workers).all(),
      projects: db.select().from(projects).all(),
      tasks: db.select().from(tasks).all(),
      milestones: db.select().from(milestones).all(),
    });
  });
}

function assertUniqueSkill(db: Db, name: string, exceptId?: number) {
  const clash = db
    .select()
    .from(skills)
    .all()
    .find((s) => s.name.toLowerCase() === name.toLowerCase() && s.id !== exceptId);
  if (clash) throw new HttpError(409, `Ya existe la habilidad «${clash.name}»`);
}

function assertSkillsExist(db: Db, ids: number[]) {
  const known = new Set(
    db
      .select()
      .from(skills)
      .all()
      .map((s) => s.id),
  );
  if (ids.some((id) => !known.has(id))) throw new HttpError(400, 'Habilidad desconocida');
}

function assertProject(db: Db, id: number) {
  if (!db.select().from(projects).where(eq(projects.id, id)).get()) throw notFound('Proyecto');
}

function assertTasksInProject(db: Db, projectId: number, ids: number[]) {
  const known = new Set(
    db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, projectId))
      .all()
      .map((t) => t.id),
  );
  if (ids.some((id) => !known.has(id))) {
    throw new HttpError(400, 'Hay tareas que no pertenecen a este proyecto');
  }
}
