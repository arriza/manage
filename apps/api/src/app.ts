import Fastify from 'fastify';
import cors from '@fastify/cors';
import { sql } from 'drizzle-orm';
import type { HealthResponse } from '@pixelops/shared';
import type { Db } from './db/client.ts';

export async function buildApp(db: Db) {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });
  await app.register(cors, { origin: true });

  app.get('/api/health', async (): Promise<HealthResponse> => {
    let ok: boolean;
    try {
      db.get(sql`select 1`);
      ok = true;
    } catch {
      ok = false;
    }
    return { status: 'ok', db: ok, version: '0.0.0' };
  });

  return app;
}
