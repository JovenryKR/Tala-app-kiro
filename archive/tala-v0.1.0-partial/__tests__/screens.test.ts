// T17: every main screen at phone and desktop width, automatic accessibility rules, and keyboard use.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import * as axe from '@axe-core/playwright';
import { asSystem, closePool } from '../../src/server/db.ts';
import { BASE, browser, demo, done, open } from './helpers.ts';
after(async () => { await done(); await closePool(); });
const shots = path.resolve('test-output/screens'); mkdirSync(shots, { recursive: true });
const one = async (sql: string) => (await asSystem(new Date(), tx => tx.one(sql)))!;
const c = await one(`select c.id, d.id doc from cases c join documents d on d.case_id=c.id where subject='Response to a request for meeting minutes'`), rel = await one(`select id from cases where subject='Response on the venue reservation'`), slip = await one(`select id from transmittals order by reference limit 1`), pkg = await one(`select t.reference from transmittals t join offices o on o.id=t.destination_id where o.key='admin_office' and not exists (select 1 from receipts r where r.transmittal_id=t.id) limit 1`);
const pages: [string, string, string][] = [['manager', 'home', '/'], ['records', 'home-records', '/'], ['liaison', 'home-liaison', '/'], ['hospital', 'home-client', '/'], ['sysadmin', 'home-admin', '/'], ['researcher', 'service', '/?s=W4'], ['adminhead', 'tracker', '/?s=tasks&who=all'], ['counsel', 'restricted', '/?s=W6'], ['hospital', 'client', '/?s=W2'], ['manager', 'record', `/case/${rel.id}`], ['assistant', 'composer', `/case/${c.id}/letter/${c.doc}`], ['researcher', 'send', `/case/${rel.id}/send`], ['researcher', 'slip', `/slip/${slip.id}`], ['receiver', 'receive', `/receive?ref=${pkg.reference}`], ['records', 'intake', '/intake'], ['hospital', 'client-intake', '/intake'], ['adminhead', 'letters', '/letters?measure=created&period=all'], ['adminhead', 'reports', '/reports'], ['manager', 'inbox', '/inbox'], ['sysadmin', 'settings', '/settings'], ['sysadmin', 'settings-type', '/settings?tab=letter_type&key=LT09'], ['sysadmin', 'settings-route', '/settings?tab=route&key=W4'], ['sysadmin', 'settings-people', '/settings?tab=people'], ['sysadmin', 'settings-activity', '/settings?tab=activity']];
for (const [who, name, url] of pages) test(`${name} fits both widths and passes the accessibility rules`, async () => {
  const p = await open(who, url);
  for (const w of [1280, 375]) {
    await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(500); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways at ${w}`);
    const AxeBuilder = axe.AxeBuilder, r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); assert.deepEqual(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), [], `${name} at ${w}`);
    await p.screenshot({ path: path.join(shots, `${name}-${w}.png`), fullPage: true });
  }
  await p.close();
});
test('the sign-in page works, and hides the demo password', async () => {
  const x = await (await browser()).newContext({ viewport: { width: 375, height: 800 } }), p = await x.newPage(); await p.goto(BASE + '/login'); assert.ok(!(await p.content()).includes(demo.password)); assert.deepEqual((await new axe.AxeBuilder({ page: p }).analyze()).violations.map(v => v.id), []);
  await p.getByLabel('Username').fill('records'); await p.getByLabel('Password').fill('wrong'); await p.getByRole('button', { name: 'Sign in' }).click(); await p.locator('p[role=alert]').waitFor(); await p.getByLabel('Password').fill(demo.password); await p.keyboard.press('Enter'); await p.getByText('Maria Lopez').first().waitFor(); await p.locator('details.menu summary').click(); await p.getByRole('button', { name: 'Sign out' }).click(); await p.getByLabel('Password').waitFor(); await x.close();
});
test('keyboard only: choose a card, open two records, and collapse', async () => {
  const p = await open('researcher', '/'); await p.keyboard.press('Tab'); assert.equal(await p.evaluate(() => document.activeElement!.textContent), 'Skip to content');
  const tabTo = async (m: (t: string) => boolean) => { for (let i = 0; i < 80; i++) { await p.keyboard.press('Tab'); if (m(await p.evaluate(() => document.activeElement?.textContent ?? ''))) { assert.notEqual(await p.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle), 'none', 'focus is visible'); return; } } throw new Error('not reachable by keyboard'); };
  await tabTo(t => t.includes('Communications')); await p.keyboard.press('Enter'); await p.waitForURL('**/?s=W4'); const rows = p.locator('a.item.r'); await rows.first().waitFor(); const [a, b] = [await rows.nth(0).locator('strong').innerText(), await rows.nth(1).locator('strong').innerText()];
  await tabTo(t => t.startsWith(a)); await p.keyboard.press('Enter'); await p.locator('.open').first().waitFor(); await rows.nth(1).focus(); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.querySelectorAll('.open').length === 2); assert.ok(b);
  await rows.nth(0).focus(); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.querySelectorAll('.open').length === 1); await p.close();
});
test('cards, filters, indicators and the As of date', async () => {
  const p = await open('researcher', '/?s=W4&type=LT11&ind=overdue'); await p.locator('.cards a').nth(0).click(); await p.waitForURL('**/?s=W1'); await p.locator('.cards a').nth(0).click(); await p.waitForURL(u => !u.search.includes('s=')); await p.locator('.kpis').waitFor({ state: 'detached' }); assert.equal(await p.locator('.cards a[aria-current="true"]').count(), 0, 'choosing the open card again returns to all categories');
  await p.goto(BASE + '/?s=W4'); const n = Number(await p.locator('.kpis a').nth(0).locator('b').innerText()); await p.locator('.kpis a').nth(0).click(); await p.waitForURL('**ind=**'); await p.waitForLoadState('networkidle'); assert.equal(await p.locator('li:not(.cols) > a.item.r').count(), Math.min(n, 25), 'the number opens exactly those records');
  const old = await one(`select to_char(min(opened_at) at time zone 'Asia/Manila' - interval '1 day','YYYY-MM-DD') d from cases`); await p.goto(`${BASE}/?s=W4&asof=${old.d}`); await p.getByText('You are looking at the position').waitFor(); assert.equal(await p.locator('.kpis a').nth(0).locator('b').innerText(), '0'); await p.close();
});
test('the home page leaves out notices with a count of zero', async () => {
  for (const who of ['hospital', 'focal', 'receiver', 'records', 'liaison', 'sysadmin']) { const p = await open(who, '/'), text = await p.locator('main').innerText(); assert.doesNotMatch(text, /(^|\n)0 (package|entr|settings draft)/, who); if (who === 'hospital') await p.getByText('Nothing needs your attention now.').waitFor(); await p.close(); }
});
test('people see the official name TALA, and not the earlier one', async () => {
  const x = await (await browser()).newContext(), l = await x.newPage(); await l.goto(BASE + '/login'); assert.equal(await l.getByRole('heading', { level: 1 }).innerText(), 'TALA'); await x.close();
  for (const [who, url] of [['manager', '/'], ['records', '/intake'], ['adminhead', '/?s=W4'], ['adminhead', '/reports'], ['sysadmin', '/settings?tab=people'], ['sysadmin', '/settings?tab=route'], ['adminhead', `/case/${rel.id}`]]) { const p = await open(who, url); assert.match(await p.title(), /TALA$/, url); assert.doesNotMatch(await p.locator('body').innerText(), /tugon/i, url); await p.close(); }
});
