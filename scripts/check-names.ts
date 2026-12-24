// Real staff names appear on the source charts. None may appear in this project.
// Only short one-way codes are kept here, so this file does not reveal a name.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.ts';
const CODES = new Set(['2e3eb3f', '506f6eb', '604cb95', '60b8515', 'e244298']);
const code = (w: string) => createHash('sha256').update('tugon-chart-names' + w).digest('hex').slice(0, 7), seen = new Map<string, boolean>(); let bad = 0;
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !/\.(ttf|png|jpe?g|pdf|docx|xlsx|pptx)$|package-lock/.test(f));
for (const f of files) { let text: string; try { text = f + '\n' + readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; } for (const w of new Set(text.toLowerCase().match(/[a-z\u00f1]{4,}/g) ?? [])) { if (!seen.has(w)) seen.set(w, CODES.has(code(w))); if (seen.get(w)) { console.error(`A name from the source charts is in ${f}`); bad++; } } }
if (bad) process.exit(1); console.log(`No name from the source charts was found in ${files.length} files.`);
