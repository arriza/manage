import { buildApp } from './app.ts';
import { createDb } from './db/client.ts';
import { isEmpty, seedDemo } from './db/seed.ts';
import { todayMadrid } from './dates.ts';

const port = Number(process.env.PORT ?? 3001);
const db = createDb();
if (isEmpty(db)) seedDemo(db, todayMadrid());
const app = await buildApp(db);

try {
  await app.listen({ port, host: '127.0.0.1' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
