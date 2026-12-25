// Rebuilds the fictional demo database. It touches only this app's own private database.
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATA, urls } from './env.ts';
import { createDatabase, start } from './db.ts';
import { migrate } from './migrate.ts';

const STARTED = 'demo data started', READY = 'demo data ready';
/** Only one setup runs at a time. A second one waits, then finds the data ready. */
export async function demoDatabase(name = 'tugon', fresh = false): Promise<boolean> {
  await start(); const c = new pg.Client((await urls()).admin); await c.connect();
  try { await c.query('select pg_advisory_lock(hashtext($1))', [`setup ${name}`]); return await setup(name, fresh, fresh); } finally { await c.end(); }
}
async function setup(name: string, fresh: boolean, clearFiles: boolean): Promise<boolean> {
  const made = await createDatabase(name, { fresh });
  await migrate(name);
  process.env.DATABASE_URL = (await urls(name)).app;
  const files = process.env.TUGON_FILES ??= path.join(DATA, 'files');
  const { asSystem, closePool } = await import('../src/server/db.ts');
  const mark = (action: string) => asSystem(new Date(), tx => tx.q('insert into config_log(at,action) values($1,$2)', [tx.now, action]));
  const [empty, half] = await asSystem(new Date(), async tx => { const has = async (a: string) => !!(await tx.one('select 1 from config_log where action=$1', [a])); return [!(await tx.one('select 1 from users limit 1')), await has(STARTED) && !(await has(READY))]; });
  if (half && !fresh) { console.log('The demo data was not finished last time. Creating it again.'); await closePool(); return setup(name, true, false); }
  if (made || empty) {
    if (clearFiles) rmSync(files, { recursive: true, force: true });
    const { seedConfig, seedPeople } = await import('../seed/base.ts');
    await mark(STARTED); await seedConfig(true); await seedPeople();
    await (await import('../seed/demo.ts')).seedCases(new Date()); await mark(READY);
  }
  await closePool();
  return made || empty;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // It resets the standard demo and nothing else, so it cannot be pointed at a restored copy by accident.
  if ((process.env.TUGON_DB ?? 'tugon') !== 'tugon' || process.env.TUGON_FILES) { console.error('This command resets only the standard demo. Clear TUGON_DB and TUGON_FILES first. Nothing was changed.'); process.exit(1); }
  if (!process.argv.includes('--yes')) { console.error('This deletes everything entered in the demo and creates the sample cases again.\nTo go on: npm run db:reset-demo -- --yes'); process.exit(1); }
  const t = Date.now(); await demoDatabase('tugon', true); console.log(`Demo data is ready (${((Date.now() - t) / 1000).toFixed(1)} s).`); }
