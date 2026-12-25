// Restores a backup beside the current data, never over it: npm run restore -- <backup folder> [new database name]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATA, urls } from './env.ts';
import { createDatabase, start } from './db.ts';
import { migrate } from './migrate.ts';
import { blob, census, pgTool, sha } from './backup.ts';
/** On a new computer the app's own login does not exist yet. */
async function roles() { const u = await urls(), c = new pg.Client(u.admin); await c.connect(); try { if (!(await c.query(`select 1 from pg_roles where rolname='tugon_app'`)).rowCount) await c.query(`create role tugon_app login password '${u.appPassword}'`); } finally { await c.end(); } }
export async function restore(from: string, db: string, files: string) {
  const m = JSON.parse(readFileSync(path.join(from, 'manifest.json'), 'utf8')) as { dumpSha256: string; files: string[] }, dump = path.join(from, 'database.dump');
  if (sha(dump) !== m.dumpSha256) throw new Error('The database copy is damaged. Nothing was restored.');
  for (const f of m.files) if (!existsSync(blob(path.join(from, 'files'), f)) || sha(blob(path.join(from, 'files'), f)) !== f) throw new Error(`A file in the backup is missing or damaged: ${f}. Nothing was restored.`);
  if (existsSync(files)) throw new Error('The folder for restored files already exists.');
  const admin = new pg.Client((await urls()).admin); await admin.connect(); const has = (await admin.query('select 1 from pg_database where datname=$1', [db])).rowCount; await admin.end(); if (has) throw new Error(`Database ${db} already exists. Choose a new name.`);
  await roles(); await createDatabase(db); try { const u = (await urls(db)).owner; pgTool('pg_restore', u, ['--no-owner', '--exit-on-error', '--single-transaction', dump]);
  mkdirSync(files, { recursive: true, mode: 0o700 }); for (const f of m.files) { mkdirSync(path.join(files, f.slice(0, 2)), { recursive: true, mode: 0o700 }); cpSync(blob(path.join(from, 'files'), f), blob(files, f)); }
  await migrate(db); return await census(u);
  } catch (e) { // take away only what this run created, so the same name can be tried again
    const c = new pg.Client((await urls()).admin); await c.connect(); try { await c.query(`drop database if exists ${db} with (force)`); } finally { await c.end(); } rmSync(files, { recursive: true, force: true }); throw e;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const from = process.argv[2]; if (!from) { console.error('Use: npm run restore -- <backup folder> [new database name]'); process.exit(1); }
  const db = process.argv[3] ?? 'tugon_restored_' + new Date().toISOString().replace(/\D/g, '').slice(0, 14), files = path.join(DATA, 'files-' + db); await start(); const r = await restore(path.resolve(from), db, files);
  console.log(`Restored and checked: ${r.rows.cases} cases, ${r.files.length} original files. The current data was not touched.\nTo open the restored copy: TUGON_DB=${db} TUGON_FILES="${files}" npm run demo`);
}
