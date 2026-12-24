// Browser and web tests against a production build with its own demo database.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, urls } from './env.ts';
import { demoDatabase } from './reset-demo.ts';
import { build } from './build.ts';
import { serve } from './serve.ts';
const out = path.join(ROOT, 'test-output'), files = path.join(out, 'e2e-files');
process.env.TUGON_FILES = files;
// Two demos: one where other offices also sign in, and the normal one where only HDMP does.
process.env.TUGON_EVERY_OFFICE = '1'; await demoDatabase('tugon_e2e', true); delete process.env.TUGON_EVERY_OFFICE; await demoDatabase('tugon_e2e_hdmp', true); build('.next-check');
const s = await serve('tugon_e2e', files, { dist: '.next-check' }), h = await serve('tugon_e2e_hdmp', files, { dist: '.next-check', port: 3080 });
const only = process.argv.slice(2), tests = readdirSync(path.join(ROOT, 'tests/e2e')).filter(f => f.endsWith('.test.ts') && (!only.length || only.some(o => f.includes(o)))).map(f => path.join('tests/e2e', f));
const child = spawn(process.execPath, ['--test', '--test-concurrency=3', '--test-timeout=170000', '--test-reporter=spec', '--test-reporter-destination=stdout', '--test-reporter=junit', `--test-reporter-destination=${path.join(out, 'e2e.xml')}`, ...tests], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, BASE: s.base, BASE_HDMP: h.base, DATABASE_HDMP: (await urls('tugon_e2e_hdmp')).app, DATABASE_URL: (await urls('tugon_e2e')).app, TUGON_FILES: files } });
child.on('exit', async c => { await Promise.all([s.stop(), h.stop()]); process.exit(c ?? 1); });
