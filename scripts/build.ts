// Builds the app only when the source is newer than the last build.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.ts';
export const next = path.join(ROOT, 'node_modules/next/dist/bin/next');
// A folder's own time counts too, because deleting a file changes only that.
const newest = (d: string): number => Math.max(statSync(d).mtimeMs, ...readdirSync(d, { withFileTypes: true }).map(e => (e.isDirectory() ? newest(path.join(d, e.name)) : statSync(path.join(d, e.name)).mtimeMs)));
export function build(dist = '.next') {
  const id = path.join(ROOT, dist, 'BUILD_ID'), at = Math.max(...['src', 'seed', 'public'].map(d => newest(path.join(ROOT, d))), ...['next.config.ts', 'package-lock.json'].map(f => statSync(path.join(ROOT, f)).mtimeMs));
  const ready = () => existsSync(id) && statSync(id).mtimeMs > at;
  if (ready()) return;
  console.log('Building the app. This takes up to a minute.');
  for (let tries = 0; ; tries++) {
    const r = spawnSync(process.execPath, [next, 'build'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, TUGON_DIST: dist, NEXT_TELEMETRY_DISABLED: '1' } });
    if (!r.status) return;
    // Another start is building the same app. Wait for it, then use its result.
    if (tries < 60 && `${r.stdout}${r.stderr}`.includes('Another next build')) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000); if (ready()) return; continue; }
    console.error(r.stdout, r.stderr); throw new Error('The build failed.');
  }
}
