import Fastify from 'fastify';
import cors from '@fastify/cors';
import { sql } from 'drizzle-orm';
import { ZodError } from 'zod';
import type { HealthResponse } from '@pixelops/shared';
import type { Db } from './db/client.ts';
import { HttpError, registerRoutes } from './routes.ts';

export async function buildApp(db: Db) {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: err.issues.map((i) => i.message).join('; ') });
    }
    if (err instanceof HttpError) {
      return reply.code(err.statusCode).send({ error: err.message });
    }
    app.log.error(err);
    return reply.code(500).send({ error: 'Error interno del servidor' });
  });

  app.get('/api/health', async (): Promise<HealthResponse> => {
    let ok: boolean;
    try {
      db.get(sql`select 1`);
      ok = true;
    } catch {
      ok = false;
    }
    return { status: 'ok', db: ok, version: '0.1.0' };
  });

  registerRoutes(app, db);
  return app;
}
