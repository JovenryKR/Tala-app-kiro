// Private PostgreSQL cluster in .data/pg. It never touches any other server on this computer.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATA, local, urls } from './env.ts';

export function pgBin(name: string): string {
  const dirs = [process.env.PG_BIN, ...(process.env.PATH ?? '').split(':')];
  for (const base of ['/opt/homebrew/opt', '/usr/local/opt', '/usr/lib/postgresql']) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).filter(x => /^(postgresql@)?\d+$/.test(x)).sort().reverse()) dirs.push(path.join(base, d, 'bin'));
  }
  for (const d of dirs) if (d && existsSync(path.join(d, name)) && existsSync(path.join(d, 'initdb'))) return path.join(d, name);
  throw new Error('PostgreSQL 16 or newer was not found. Install it (macOS: brew install postgresql@18) or set PG_BIN to its bin folder.');
}
const run = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, LC_ALL: 'C' } });
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} failed: ${r.stderr}`);
};
const dir = path.join(DATA, 'pg');

export async function start() {
  const l = await local();
  if (!existsSync(path.join(dir, 'PG_VERSION'))) {
    mkdirSync(DATA, { recursive: true });
    const pw = path.join(DATA, 'pw.tmp');
    writeFileSync(pw, l.ownerPassword, { mode: 0o600 });
    try { run(pgBin('initdb'), ['-D', dir, '-U', 'tugon_owner', '-A', 'scram-sha-256', '--pwfile', pw, '-E', 'UTF8', '--locale=C']); }
    finally { rmSync(pw, { force: true }); }
  }
  if (spawnSync(pgBin('pg_ctl'), ['-D', dir, 'status']).status !== 0)
    run(pgBin('pg_ctl'), ['-D', dir, '-l', path.join(DATA, 'pg.log'), '-w', '-o', `-p ${l.port} -c listen_addresses=127.0.0.1 -c unix_socket_directories='' -c max_connections=100`, 'start']);
}
export async function stop() {
  if (existsSync(dir) && spawnSync(pgBin('pg_ctl'), ['-D', dir, 'status']).status === 0) run(pgBin('pg_ctl'), ['-D', dir, '-m', 'fast', '-w', 'stop']);
}
export async function createDatabase(name: string, { fresh = false, template = '' } = {}) {
  if (!/^tugon[a-z0-9_]*$/.test(name)) throw new Error('Refusing database name ' + name);
  const c = new pg.Client((await urls()).admin);
  await c.connect();
  try {
    if (fresh) await c.query(`drop database if exists ${name} with (force)`);
    const r = await c.query('select 1 from pg_database where datname=$1', [name]);
    if (!r.rowCount) await c.query(`create database ${name} ${template ? `template ${template}` : ''}`);
    return !r.rowCount;
  } finally { await c.end(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (cmd === 'start') { await start(); console.log('Database is running.'); }
  else if (cmd === 'stop') { await stop(); console.log('Database is stopped.'); }
  else { console.error('Use: node scripts/db.ts start|stop'); process.exit(1); }
}
