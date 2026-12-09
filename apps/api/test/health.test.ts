import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from '@pixelops/shared';
import { buildApp } from '../src/app.ts';
import { createDb } from '../src/db/client.ts';

describe('GET /api/health', () => {
  it('responde ok con la base de datos accesible', async () => {
    const app = await buildApp(createDb(':memory:'));
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = HealthResponseSchema.parse(res.json());
    expect(body.db).toBe(true);
    await app.close();
  });
});
