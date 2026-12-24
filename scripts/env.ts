// Finds or creates this copy's private settings. Nothing here is shared with other projects.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const DATA = process.env.TUGON_DATA_DIR ?? path.join(ROOT, '.data');
export interface Local { port: number; ownerPassword: string; appPassword: string }

export function freePort(from: number): Promise<number> {
  return new Promise(resolve => {
    const s = createServer();
    s.once('error', () => resolve(freePort(from + 1)));
    s.listen(from, '127.0.0.1', () => s.close(() => resolve(from)));
  });
}
export async function local(): Promise<Local> {
  const file = path.join(DATA, 'local.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  mkdirSync(DATA, { recursive: true, mode: 0o700 });
  const v = { port: await freePort(5544), ownerPassword: randomBytes(24).toString('hex'), appPassword: randomBytes(24).toString('hex') };
  writeFileSync(file, JSON.stringify(v), { mode: 0o600 });
  return v;
}
export async function urls(db = 'tugon') {
  const l = await local();
  return {
    owner: `postgres://tugon_owner:${l.ownerPassword}@127.0.0.1:${l.port}/${db}`,
    app: `postgres://tugon_app:${l.appPassword}@127.0.0.1:${l.port}/${db}`,
    admin: `postgres://tugon_owner:${l.ownerPassword}@127.0.0.1:${l.port}/postgres`,
    appPassword: l.appPassword,
  };
}
