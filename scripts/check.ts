// The one command that runs every check: npm run check
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.ts';
import { build } from './build.ts';
const out = path.join(ROOT, 'test-output'); mkdirSync(out, { recursive: true }); const results: { name: string; ok: boolean; seconds: number; passed?: number; failed?: number }[] = [];
const step = (name: string, args: string[]) => new Promise<void>(res => {
  const t = Date.now(), log = path.join(out, `${name.replace(/\W+/g, '-')}.log`), f = createWriteStream(log), c = spawn(process.execPath, args, { cwd: ROOT }); c.stdout.pipe(f, { end: false }); c.stderr.pipe(f, { end: false });
  c.on('close', code => f.end(() => { const s = readFileSync(log, 'utf8'), n = (k: string) => { const m = s.match(new RegExp(`ℹ ${k} (\\d+)`)); return m ? Number(m[1]) : undefined; }, r = { name, ok: code === 0, seconds: Math.round((Date.now() - t) / 100) / 10, passed: n('pass'), failed: n('fail') }; results.push(r); console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${name}${r.passed !== undefined ? `: ${r.passed} passed, ${r.failed} failed` : ''} (${r.seconds} s)`); if (!r.ok) console.log(s.split('failing tests').at(-1)!.slice(-4000)); res(); }));
});
await Promise.all([step('types', ['node_modules/typescript/bin/tsc', '--noEmit']), step('names', ['scripts/check-names.ts']), step('unit tests', ['--test', 'tests/unit/letter.test.ts', 'tests/unit/time.test.ts'])]);
if (results.every(r => r.ok)) { await step('server tests', ['scripts/test-integration.ts']); build('.next-check'); await step('browser tests', ['scripts/test-e2e.ts']); await step('load and recovery drill', ['scripts/load.ts']); }
writeFileSync(path.join(out, 'summary.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 2)); const ok = results.length === 6 && results.every(r => r.ok); console.log(ok ? '\nEvery check passed. Details are in test-output.' : '\nSome checks failed. Details are in test-output.'); process.exit(ok ? 0 : 1);
