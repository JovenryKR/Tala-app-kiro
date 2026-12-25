#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendDir = path.join(root, 'frontend');

const apiPort = process.env.PORT || '3000';
const webPort = process.env.FRONTEND_PORT || '3001';

const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const nextCli = path.join(frontendDir, 'node_modules', 'next', 'dist', 'bin', 'next');

console.log('Starting TUGON full stack:');
console.log(`  Backend API : http://localhost:${apiPort}`);
console.log(`  Frontend UI : http://localhost:${webPort}`);

const children = [
  spawn(process.execPath, [tsxCli, 'watch', 'src/index.ts'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, PORT: apiPort, FRONTEND_URL: `http://localhost:${webPort}` },
  }),
  spawn(process.execPath, [nextCli, 'dev', '-p', webPort], {
    cwd: frontendDir,
    stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_API_URL: `http://localhost:${apiPort}` },
  }),
];

let stopping = false;
function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (!stopping) {
      shutdown('SIGTERM');
      process.exit(code ?? 0);
    }
  });
}
