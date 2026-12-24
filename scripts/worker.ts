// Sends reminders and notifications every 30 seconds. Start it beside the web app: npm run worker
import { asSystem, closePool } from '../src/server/db.ts';
import { tick } from '../src/server/worker.ts';
import { urls } from './env.ts';
process.env.DATABASE_URL ??= (await urls(process.env.TUGON_DB ?? 'tugon')).app;
let on = true; for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { on = false; });
const once = process.argv.includes('--once');
do {
  try { await tick(); await asSystem(new Date(), tx => tx.q(`delete from login_attempts where at < now() - interval '30 days'`)).catch(() => {}); } catch (e) { console.error('worker:', (e as { code?: string }).code ?? 'error'); }
  for (let i = 0; !once && on && i < 30; i++) await new Promise(r => setTimeout(r, 1000));
} while (on && !once);
await closePool();
