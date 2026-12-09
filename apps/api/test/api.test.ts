import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { PlanResult, ProjectDetail } from '@pixelops/shared';
import { buildApp } from '../src/app.ts';
import { createDb } from '../src/db/client.ts';
import { seedDemo } from '../src/db/seed.ts';

let app: FastifyInstance;

beforeEach(async () => {
  app = await buildApp(createDb(':memory:'));
});
afterEach(() => app.close());

const call = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: unknown) => {
  const res = await app.inject({ method, url, payload: payload as object });
  return { status: res.statusCode, body: res.body ? res.json() : undefined };
};

describe('API', () => {
  it('crea habilidades, trabajadores, proyecto, tareas e hito y planifica', async () => {
    const be = (await call('POST', '/api/skills', { name: 'Backend' })).body;
    expect((await call('POST', '/api/skills', { name: 'backend' })).status).toBe(409);

    const w = await call('POST', '/api/workers', {
      name: 'Ana',
      color: 'sky',
      avatar: { skin: 0, hair: 'short', hairColor: 0, accessory: 'none' },
      weeklyHours: 40,
      focus: 1,
      skills: [{ skillId: be.id, level: 3 }],
    });
    expect(w.status).toBe(201);

    const p = (
      await call('POST', '/api/projects', {
        name: 'Web',
        client: null,
        priority: 3,
        startDate: '2027-01-04',
      })
    ).body;
    const t1 = (
      await call('POST', `/api/projects/${p.id}/tasks`, {
        name: 'API',
        effortHours: 16,
        skillId: be.id,
        minLevel: 2,
        dependsOn: [],
      })
    ).body;
    const t2 = (
      await call('POST', `/api/projects/${p.id}/tasks`, {
        name: 'Tests',
        effortHours: 8,
        skillId: be.id,
        minLevel: 1,
        dependsOn: [t1.id],
      })
    ).body;
    await call('POST', `/api/projects/${p.id}/milestones`, {
      name: 'Entrega',
      dueDate: '2027-01-08',
      taskIds: [t2.id],
    });

    const detail = (await call('GET', `/api/projects/${p.id}`)).body as ProjectDetail;
    expect(detail.tasks).toHaveLength(2);
    expect(detail.milestones).toHaveLength(1);

    const result = (await call('GET', '/api/plan?from=2027-01-04')).body as PlanResult;
    expect(result.schedule.map((s) => [s.taskId, s.start, s.end])).toEqual([
      [t1.id, '2027-01-04', '2027-01-05'],
      [t2.id, '2027-01-06', '2027-01-06'],
    ]);
    expect(result.milestones[0]!.lateDays).toBe(0);
  });

  it('valida la entrada con mensajes en español', async () => {
    const r = await call('POST', '/api/skills', { name: '' });
    expect(r.status).toBe(400);
    expect(r.body.error).toContain('obligatorio');
  });

  it('no deja borrar una habilidad en uso', async () => {
    const be = (await call('POST', '/api/skills', { name: 'Backend' })).body;
    await call('POST', '/api/workers', {
      name: 'Ana',
      color: 'sky',
      avatar: { skin: 0, hair: 'short', hairColor: 0, accessory: 'none' },
      weeklyHours: 40,
      focus: 1,
      skills: [{ skillId: be.id, level: 3 }],
    });
    expect((await call('DELETE', `/api/skills/${be.id}`)).status).toBe(409);
  });

  it('al borrar una tarea la quita de dependencias e hitos', async () => {
    const be = (await call('POST', '/api/skills', { name: 'Backend' })).body;
    const p = (
      await call('POST', '/api/projects', {
        name: 'Web',
        client: null,
        priority: 3,
        startDate: '2027-01-04',
      })
    ).body;
    const t1 = (
      await call('POST', `/api/projects/${p.id}/tasks`, {
        name: 'A',
        effortHours: 8,
        skillId: be.id,
        minLevel: 1,
        dependsOn: [],
      })
    ).body;
    await call('POST', `/api/projects/${p.id}/tasks`, {
      name: 'B',
      effortHours: 8,
      skillId: be.id,
      minLevel: 1,
      dependsOn: [t1.id],
    });
    await call('POST', `/api/projects/${p.id}/milestones`, {
      name: 'H',
      dueDate: '2027-01-08',
      taskIds: [t1.id],
    });
    await call('DELETE', `/api/tasks/${t1.id}`);
    const detail = (await call('GET', `/api/projects/${p.id}`)).body as ProjectDetail;
    expect(detail.tasks[0]!.dependsOn).toEqual([]);
    expect(detail.milestones[0]!.taskIds).toEqual([]);
  });

  it('los datos de ejemplo se planifican con avisos útiles', async () => {
    const db = createDb(':memory:');
    seedDemo(db, '2027-01-04');
    const demo = await buildApp(db);
    const res = await demo.inject({ method: 'GET', url: '/api/plan?from=2027-01-04' });
    const r = res.json() as PlanResult;
    expect(r.schedule.length).toBeGreaterThan(5);
    const kinds = r.warnings.map((w) => w.kind);
    expect(kinds).toContain('no_candidate'); // nadie sabe Seguridad
    expect(kinds).toContain('bottleneck'); // solo Marta cubre Diseño UI nivel 3+
    await demo.close();
  });
});

describe('migración del avatar', () => {
  it('los trabajadores nuevos guardan su avatar', async () => {
    const db = createDb(':memory:');
    const app = await buildApp(db);
    const be = (
      await app.inject({ method: 'POST', url: '/api/skills', payload: { name: 'X' } })
    ).json();
    const avatar = { skin: 3, hair: 'bun', hairColor: 2, accessory: 'cap' };
    const w = await app.inject({
      method: 'POST',
      url: '/api/workers',
      payload: {
        name: 'Eva',
        color: 'red',
        avatar,
        weeklyHours: 40,
        focus: 0.8,
        skills: [{ skillId: be.id, level: 2 }],
      },
    });
    expect(w.json().avatar).toEqual(avatar);
    await app.close();
  });
});
