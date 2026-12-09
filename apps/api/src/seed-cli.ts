import { createDb } from './db/client.ts';
import { clearAll, seedDemo } from './db/seed.ts';
import { todayMadrid } from './dates.ts';

const db = createDb();
clearAll(db);
seedDemo(db, todayMadrid());
console.log('Datos de ejemplo cargados (se han borrado los anteriores).');
