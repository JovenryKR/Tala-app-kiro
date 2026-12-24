// The one command that starts TALA with fictional data: npm run demo
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { DATA, ROOT, freePort, urls } from './env.ts';
import { demoDatabase } from './reset-demo.ts';
import { build, next } from './build.ts';

const db = process.env.TUGON_DB ?? 'tugon', files = process.env.TUGON_FILES ?? path.join(DATA, 'files');
if (await demoDatabase(db)) console.log('Created the demo data.');
build();
const port = await freePort(Number(process.env.PORT ?? 3040)), host = process.env.TUGON_LAN === '1' ? '0.0.0.0' : '127.0.0.1';
const env = { ...process.env, DATABASE_URL: (await urls(db)).app, TUGON_FILES: files, TUGON_ROOT: ROOT, TUGON_DEMO: '1', NEXT_TELEMETRY_DISABLED: '1' };
const kids: ChildProcess[] = [spawn(process.execPath, [next, 'start', '-p', String(port), '-H', host], { cwd: ROOT, stdio: ['inherit', 'ignore', 'inherit'], env }), spawn(process.execPath, ['scripts/worker.ts'], { cwd: ROOT, stdio: 'inherit', env })];
const stop = () => { for (const k of kids) k.kill('SIGTERM'); };
let up = false; for (let i = 0; i < 150 && !up; i++) { up = !!(await fetch(`http://127.0.0.1:${port}/api/health`).catch(() => null))?.ok; if (!up) await new Promise(r => setTimeout(r, 200)); }
if (!up) { console.error('TALA did not start. See the messages above.'); stop(); process.exit(1); }
kids[1].on('exit', c => { if (c) console.error('Reminders have stopped working. Stop TALA with Ctrl+C and start it again.'); });
console.log(`\nTALA is ready at http://localhost:${port}\nDemo people and their password are in seed/demo-accounts.json. Press Ctrl+C to stop.\n`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, stop);
kids[0].on('exit', c => { stop(); process.exit(c ?? 0); });
