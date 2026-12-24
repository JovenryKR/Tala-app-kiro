// Starts one production server for a given database and waits until it answers.
import { spawn, type ChildProcess } from 'node:child_process';
import { next } from './build.ts';
import { ROOT, freePort, urls } from './env.ts';
export interface Served { base: string; child: ChildProcess; stop: () => Promise<void> }
export async function serve(db: string, files: string, o: { dist?: string; port?: number; quiet?: boolean } = {}): Promise<Served> {
  const port = await freePort(o.port ?? 3060), base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [next, 'start', '-p', String(port), '-H', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'ignore', o.quiet ? 'ignore' : 'inherit'], env: { ...process.env, DATABASE_URL: (await urls(db)).app, TUGON_FILES: files, TUGON_ROOT: ROOT, TUGON_DEMO: '1', TUGON_DIST: o.dist ?? '.next', NEXT_TELEMETRY_DISABLED: '1' } });
  const gone = new Promise<void>(r => child.once('exit', () => r()));
  for (let i = 0; ; i++) { if ((await fetch(`${base}/api/health`).catch(() => null))?.ok) break; if (i > 150 || child.exitCode !== null) { child.kill(); throw new Error('The server did not start.'); } await new Promise(r => setTimeout(r, 200)); }
  return { base, child, stop: async () => { child.kill('SIGTERM'); await gone; } };
}
