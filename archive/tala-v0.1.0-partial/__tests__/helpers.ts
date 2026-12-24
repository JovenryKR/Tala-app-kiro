import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { type Browser, type BrowserContext, type Locator, type Page } from 'playwright';
import { launch } from './browser.ts';
export const BASE = process.env.BASE!, demo = JSON.parse(readFileSync(new URL('../../seed/demo-accounts.json', import.meta.url), 'utf8'));
let b: Promise<Browser> | undefined; const people = new Map<string, Promise<BrowserContext>>();
export const browser = () => (b ??= launch());
export const done = async () => { if (b) await (await b).close(); };
/** One signed-in browser per person. Any script error or failed page fails the test that opened it. */
export function as(who: string): Promise<BrowserContext> {
  if (!people.has(who)) people.set(who, (async () => { const c = await (await browser()).newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Manila' }); c.setDefaultTimeout(15_000); const r = await c.request.post(`${BASE}/api/login`, { data: { username: who, password: demo.password }, headers: { origin: BASE } }); assert.ok(r.ok(), `sign in as ${who}`); return c; })());
  return people.get(who)!;
}
export async function open(who: string, url: string): Promise<Page> {
  const p = await (await as(who)).newPage(); p.on('pageerror', e => { throw new Error(`${who} ${url}: ${e.message}`); });
  const r = await p.goto(BASE + url, { waitUntil: 'networkidle' }); assert.equal(r!.status(), 200, `${who} ${url}`); return p;
}
export const get = async (who: string, url: string) => { const r = await (await as(who)).request.get(BASE + url); return { status: r.status(), text: await r.text(), headers: r.headers() }; };
export const post = async (who: string, cmd: string, data: unknown, key = crypto.randomUUID()) => { const r = await (await as(who)).request.post(`${BASE}/api/do/${cmd}`, { data, headers: { origin: BASE, 'idempotency-key': key } }); return { status: r.status(), body: await r.json() }; };
/** Opens a small form by its button, fills it, sends it and waits for the answer. */
export async function act(at: Page | Locator, label: string, fill?: (f: Locator) => Promise<unknown>, submit?: string) {
  const page = 'goto' in at ? at : at.page(), box = at.locator('details.act').filter({ has: page.locator('summary', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) }).first();
  await box.locator('> summary').click(); if (fill) await fill(box);
  const answer = page.waitForResponse(r => r.url().includes('/api/do/')); await box.getByRole('button', { name: submit ?? label, exact: true }).click();
  const r = await answer; assert.ok(r.ok(), `${label}: ${await r.text()}`); await page.waitForLoadState('networkidle'); return r.json();
}
