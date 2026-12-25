// Copies the database and the original files into one folder: npm run backup -- [folder]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATA, urls } from './env.ts';
import { pgBin, start } from './db.ts';
export const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
export const blob = (dir: string, s: string) => path.join(dir, s.slice(0, 2), s);
const secret = (u: string) => { const x = new URL(u); return { args: ['-h', x.hostname, '-p', x.port, '-U', x.username, '-d', x.pathname.slice(1)], env: { ...process.env, LC_ALL: 'C', PGPASSWORD: x.password } }; };
export function pgTool(tool: string, url: string, extra: string[]) { const s = secret(url), r = spawnSync(pgBin(tool), [...s.args, ...extra], { encoding: 'utf8', env: s.env }); if (r.status !== 0) throw new Error(`${tool} failed: ${r.stderr.slice(0, 500)}`); }
/** Row counts of every table, and the fingerprints of every stored file. */
export async function census(url: string) {
  const c = new pg.Client(url); await c.connect();
  try {
    const rows: Record<string, number> = {}; for (const t of (await c.query(`select tablename from pg_tables where schemaname='public' order by 1`)).rows) rows[t.tablename] = (await c.query(`select count(*)::int n from "${t.tablename}"`)).rows[0].n;
    return { rows, files: (await c.query('select distinct sha256 from files order by 1')).rows.map(r => r.sha256 as string), migrations: (await c.query('select name, sha256 from schema_migrations order by 1')).rows };
  } finally { await c.end(); }
}
export async function backup(db: string, files: string, out: string) {
  if (existsSync(out)) throw new Error('That folder already exists. A backup never overwrites another.');
  // Written under another name first, so a folder with the final name is always complete.
  const part = `${out}.unfinished-${process.pid}`; try { const r = await copy(db, files, part); renameSync(part, out); return r; } catch (e) { rmSync(part, { recursive: true, force: true }); throw e; }
}
async function copy(db: string, files: string, out: string) {
  mkdirSync(out, { recursive: true, mode: 0o700 }); const u = (await urls(db)).owner, dump = path.join(out, 'database.dump');
  pgTool('pg_dump', u, ['-Fc', '--no-owner', '-f', dump]);
  // Files are stored before their record and never change, so copying them after the dump cannot miss one.
  const list = (await census(u)).files; for (const f of list) { mkdirSync(path.join(out, 'files', f.slice(0, 2)), { recursive: true, mode: 0o700 }); cpSync(blob(files, f), blob(path.join(out, 'files'), f)); if (sha(blob(path.join(out, 'files'), f)) !== f) throw new Error('A stored file is damaged: ' + f); }
  writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ madeAt: new Date().toISOString(), database: db, dumpSha256: sha(dump), files: list }, null, 2), { mode: 0o600 });
  return { files: list.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await start(); const out = path.resolve(process.argv[2] ?? path.join(DATA, 'backups', new Date().toISOString().replace(/[:.]/g, '-'))), r = await backup(process.env.TUGON_DB ?? 'tugon', process.env.TUGON_FILES ?? path.join(DATA, 'files'), out);
  console.log(`Backup finished: ${out}\n${r.files} original files. It contains restricted records, so keep it in a protected place.`);
}
