import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { ROOT, urls } from './env.ts';
import { createDatabase, start } from './db.ts';

export async function migrate(db: string) {
  const u = await urls(db);
  const c = new pg.Client(u.owner);
  await c.connect();
  try {
    await c.query('select pg_advisory_lock(7710)');
    if (!(await c.query(`select 1 from pg_roles where rolname='tugon_app'`)).rowCount)
      await c.query(`create role tugon_app login password '${u.appPassword}'`);
    await c.query('create table if not exists schema_migrations(name text primary key, sha256 text not null, applied_at timestamptz not null default now())');
    const dir = path.join(ROOT, 'db/migrations');
    for (const f of readdirSync(dir).filter(x => x.endsWith('.sql')).sort()) {
      const sql = readFileSync(path.join(dir, f), 'utf8');
      const sha = createHash('sha256').update(sql).digest('hex');
      const done = await c.query('select sha256 from schema_migrations where name=$1', [f]);
      if (done.rowCount) {
        if (done.rows[0].sha256 !== sha) throw new Error(`Migration ${f} changed after it was applied. Add a new migration instead.`);
        continue;
      }
      await c.query('begin');
      try { await c.query(sql); await c.query('insert into schema_migrations(name,sha256) values($1,$2)', [f, sha]); await c.query('commit'); }
      catch (e) { await c.query('rollback'); throw e; }
    }
  } finally { await c.end(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { await start(); await createDatabase('tugon'); await migrate('tugon'); console.log('Database schema is up to date.'); }
