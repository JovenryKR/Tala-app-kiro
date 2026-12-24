// Builds one prepared database, then runs the test files side by side, each on its own copy.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { ROOT, urls } from './env.ts';
import { createDatabase, start } from './db.ts';
import { migrate } from './migrate.ts';

await start();
await createDatabase('tugon_tpl', { fresh: true });
await migrate('tugon_tpl');
process.env.DATABASE_URL = (await urls('tugon_tpl')).app;
// The app role may not write identity setup in bulk elsewhere; the seed uses the same role as the app.
const { seedConfig, seedPeople } = await import('../seed/base.ts');
await seedConfig(true, true); await seedPeople();
await (await import('../src/server/db.ts')).closePool();
const admin = new pg.Client((await urls()).admin); await admin.connect();
for (const r of (await admin.query(`select datname from pg_database where starts_with(datname, 'tugon_t_')`)).rows) await admin.query(`drop database if exists ${r.datname} with (force)`);
await admin.end();
const out = path.join(ROOT, 'test-output'); rmSync(path.join(out, 'files'), { recursive: true, force: true }); mkdirSync(path.join(out, 'files'), { recursive: true });
const only = process.argv.slice(2), files = readdirSync(path.join(ROOT, 'tests/integration')).filter(f => f.endsWith('.test.ts') && (!only.length || only.some(o => f.includes(o)))).map(f => path.join('tests/integration', f));
const child = spawn(process.execPath, ['--test', '--test-concurrency=4', '--test-reporter=spec', '--test-reporter-destination=stdout', '--test-reporter=junit', `--test-reporter-destination=${path.join(out, 'integration.xml')}`, ...files], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, TUGON_FILES: path.join(out, 'files') } });
child.on('exit', c => process.exit(c ?? 1));
