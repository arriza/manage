import { buildApp } from './app.ts';
import { createDb } from './db/client.ts';

const port = Number(process.env.PORT ?? 3001);
const app = await buildApp(createDb());

try {
  await app.listen({ port, host: '127.0.0.1' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
