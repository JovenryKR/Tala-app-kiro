// The normal set-up: HDMP staff sign in, other offices use the QR code on the slip, and the manager has a page of their own.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import * as axe from '@axe-core/playwright';
import jsqr from 'jsqr';
import pg from 'pg';
import type { Page } from 'playwright';
import { act, browser, demo, done } from './helpers.ts';
const BASE = process.env.BASE_HDMP!, db = new pg.Client(process.env.DATABASE_HDMP!), shots = path.join(import.meta.dirname, '../../test-output/screens'); mkdirSync(shots, { recursive: true }); await db.connect(); await db.query(`select set_config('app.system','on',false)`);
after(async () => { await db.end(); await done(); });
const one = async (q: string, a: unknown[] = []) => (await db.query(q, a)).rows[0];
async function as(who: string | null, width = 1280) { const c = await (await browser()).newContext({ viewport: { width, height: 850 }, timezoneId: 'Asia/Manila' }); c.setDefaultTimeout(15_000); if (who) assert.ok((await c.request.post(`${BASE}/api/login`, { data: { username: who, password: demo.password }, headers: { origin: BASE } })).ok(), who); return c; }
async function fine(p: Page, name: string, widths = [1280, 375]) {
  for (const w of widths) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways at ${w}`);
    const r = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); assert.deepEqual(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), [], `${name} at ${w}`); await p.screenshot({ path: path.join(shots, `hdmp-${name}-${w}.png`), fullPage: true }); }
}
/** Reads the printed code the way a phone would. */
async function scan(p: Page): Promise<string> {
  const d = await p.locator('[role=img][aria-label^="QR code"] svg').evaluate(async el => { const i = new Image(); i.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(el)); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 500; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 500, 500); g.drawImage(i, 0, 0, 500, 500); return [...g.getImageData(0, 0, 500, 500).data]; });
  return ((jsqr as unknown as { default?: typeof jsqr }).default ?? jsqr)(new Uint8ClampedArray(d), 500, 500)!.data;
}
test('only HDMP people are offered at sign-in, and others are told to use the QR code', async () => {
  const c = await as(null), p = await c.newPage(); await p.goto(BASE + '/login'); const list = await p.locator('#who option').allInnerTexts(); assert.ok(list.includes('Manager') && !list.some(t => /focal|Receiving/i.test(t)), list.join());
  await p.getByLabel('Username').fill('plo'); await p.getByLabel('Password').fill(demo.password); await p.getByRole('button', { name: 'Sign in' }).click(); await p.getByText('scan the QR code on the slip').waitFor(); await c.close();
});
test('the manager sees decisions, risks, paper and people, not the 1 to 8 cards', async () => {
  const c = await as('manager'), p = await c.newPage(); await p.goto(BASE + '/', { waitUntil: 'networkidle' }); assert.equal(await p.locator('.cards').count(), 0); for (const h of ['Waiting for you', 'At risk', 'Paper outside HDMP', 'Team workload', 'Where work piles up', 'This month']) await p.getByRole('region', { name: h }).waitFor();
  await fine(p, 'manager'); await p.setViewportSize({ width: 1280, height: 850 }); await p.locator('.svc a', { hasText: 'Hospital' }).first().click().catch(() => p.locator('.svc a').nth(2).click()); await p.waitForURL('**/?f=W2'); await p.getByRole('link', { name: /See every record in/ }).click(); await p.waitForURL('**/?s=W2'); assert.equal(await p.locator('.cards').count(), 0); await p.locator('.kpis').first().waitFor(); await p.locator('.svc a').first().click(); await p.getByRole('region', { name: 'Waiting for you' }).waitFor(); await c.close();
  const r = await as('researcher'), q = await r.newPage(); await q.goto(BASE + '/'); assert.equal(await q.locator('.cards a').count(), 8); assert.equal(await q.getByText('Team workload').count(), 0); await r.close();
});
test('the manager reassigns a late case from the first page', async () => {
  const c = await as('manager'), p = await c.newPage(); await p.goto(BASE + '/', { waitUntil: 'networkidle' }); const row = p.getByRole('region', { name: 'At risk' }).locator('li').filter({ has: p.locator('summary', { hasText: 'Reassign' }) }).first();
  await act(row, 'Reassign', async f => { const boxes = f.locator('input[type=checkbox]:not(:checked)'); if (await boxes.count()) await boxes.first().check(); await f.getByLabel('Reason').fill('Balancing work'); }); await c.close();
});
test('from the printed slip to the return: an office with a phone and no account', async () => {
  const x = await one(`select c.id from cases c join case_status s on s.case_id=c.id and s.valid_to is null and s.status='open' where c.subject='Endorsement of a sample internship request'`), staff = await as('researcher'), s = await staff.newPage();
  await s.goto(`${BASE}/case/${x.id}/send`); await s.getByLabel(/Send for action/).check(); await s.getByLabel('Destination', { exact: true }).selectOption({ label: 'Provincial Legal Office (PLO)' }); await s.getByLabel('For whom').fill('PLO front desk'); await s.getByRole('button', { name: /Add an enclosure/ }).click(); await s.getByLabel('Item', { exact: true }).fill('Internship folder'); await s.getByLabel('Pages', { exact: true }).fill('6'); await s.getByRole('button', { name: 'Create transmittal' }).click(); await s.waitForURL('**/slip/**');
  await s.getByText('No account is needed').waitFor(); await fine(s, 'slip'); const url = await scan(s); assert.match(url, /\/r\/[\w-]{22}$/);
  const phone = await as(null, 375), p = await phone.newPage(); await p.goto(url, { waitUntil: 'networkidle' }); const text = await p.locator('main').innerText(); assert.ok(!/internship request|LS-/.test(text), 'the page never names the case'); await fine(p, 'scan', [1280, 375]);
  await p.getByLabel('Your full name').fill('Rico Samonte'); await p.getByLabel('Your position').fill('Administrative Aide'); await p.getByLabel(/Pages counted/).fill('6');
  await phone.setOffline(true); await p.getByRole('button', { name: 'Confirm receipt' }).click(); await p.getByText('There is no connection').waitFor(); assert.equal(await p.getByLabel('Your full name').inputValue(), 'Rico Samonte'); await phone.setOffline(false);
  await p.getByRole('button', { name: 'Confirm receipt' }).click(); await p.getByText('TALA shows this paper with your office').waitFor(); await fine(p, 'scan-held', [375]);
  await s.goto(`${BASE}/case/${x.id}`, { waitUntil: 'networkidle' }); await s.getByRole('region', { name: 'Paper trail' }).getByText('Rico Samonte, Administrative Aide').waitFor();
  await p.getByLabel('Your full name').fill('Rico Samonte'); await p.getByLabel('Your position').fill('Administrative Aide'); await p.getByLabel('Who will carry it').fill('Arvin Delmonte'); await p.getByRole('button', { name: /on its way back/ }).click(); await p.getByText('HDMP will confirm when the paper arrives').waitFor();
  await s.goto(`${BASE}/receive`, { waitUntil: 'networkidle' }); await s.getByRole('heading', { name: 'On its way back to HDMP' }).waitFor(); await s.goto(url); await s.waitForURL('**/receive?ref=**'); await s.getByRole('link', { name: 'Open the case' }).click(); await s.waitForURL('**/case/**');
  await s.locator('summary', { hasText: 'Record the return to HDMP' }).click(); await s.getByLabel(/Pages counted/).fill('6'); await s.getByRole('button', { name: 'Confirm the return' }).click(); await s.getByRole('region', { name: 'Paper trail' }).getByText('Provincial Legal Office (PLO) to HDMP').waitFor(); await s.getByText('the paper is back with HDMP').waitFor(); await fine(s, 'trail');
  await p.reload(); await p.getByText('This QR code has ended').waitFor(); await phone.close(); await staff.close();
});
test('a made-up code, another site and a signed-in person are all refused', async () => {
  const c = await as(null), p = await c.newPage(); await p.goto(`${BASE}/r/${'A'.repeat(22)}`); await p.getByText('This QR code is not in use').waitFor(); const t = await one(`select t.token from transmittals t where t.recalled_at is null and not exists (select 1 from receipts r where r.transmittal_id=t.id) limit 1`), body = { action: 'receive', name: 'Some Person', position: 'Clerk', items: [{ id: crypto.randomUUID(), accepted: true, pages: 1, condition: 'good' }] };
  assert.equal((await c.request.post(`${BASE}/api/r/${t.token}`, { data: body, headers: { origin: 'http://elsewhere.example' } })).status(), 403); assert.equal((await c.request.post(`${BASE}/api/r/${t.token}`, { data: body, headers: { origin: BASE } })).status(), 422); assert.equal((await c.request.post(`${BASE}/api/r/${t.token}`, { data: 'x', headers: { origin: BASE } })).status(), 422); await c.close();
  const s = await as('records'), r = await s.request.post(`${BASE}/api/r/${t.token}`, { data: body, headers: { origin: BASE } }); assert.equal(r.status(), 403); assert.match(await r.text(), /signed in/); await s.close();
});
