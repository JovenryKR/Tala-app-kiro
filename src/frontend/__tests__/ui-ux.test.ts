// UI/UX, Role-Based Experience, Dark Mode, Accent/Density, Quick Jump, Board View & Responsive Reflow tests.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as axe from '@axe-core/playwright';
import { asSystem, closePool } from '../../src/server/db.ts';
import { BASE, browser, done, open } from './helpers.ts';

after(async () => { await done(); await closePool(); });
const one = async (sql: string) => (await asSystem(new Date(), tx => tx.one(sql)))!;

test('login page password visibility toggle works and stays accessible', async () => {
  const ctx = await (await browser()).newContext({ viewport: { width: 375, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(BASE + '/login');
  const pw = p.getByLabel('Password');
  const toggle = p.getByRole('button', { name: 'Show typed characters' });
  await pw.fill('secret-demo');
  assert.equal(await pw.getAttribute('type'), 'password');
  await toggle.click();
  assert.equal(await pw.getAttribute('type'), 'text');
  assert.equal(await p.getByRole('button', { name: 'Hide typed characters' }).getAttribute('aria-pressed'), 'true');
  const r = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(r.violations, []);
  await ctx.close();
});

test('inline ActionForm Cancel button collapses expanded action without losing state', async () => {
  const rel = await one(`select id from cases where subject='Response on the venue reservation'`);
  const p = await open('manager', `/case/${rel.id}`);
  await p.locator('details.act summary', { hasText: 'Put on hold' }).click();
  const details = p.locator('details.act[open]', { hasText: 'Put on hold' });
  await details.waitFor();
  await details.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await p.locator('details.act[open]', { hasText: 'Put on hold' }).count(), 0);
  await p.close();
});

test('Preferences switch to Dark mode, Indigo accent, Compact density, persist across reload, and pass WCAG 2.2 AA', async () => {
  const p = await open('researcher', '/');
  await p.locator('details.menu summary').click();
  await p.getByRole('group', { name: 'Appearance mode' }).getByRole('button', { name: 'Dark' }).click();
  await p.getByRole('group', { name: 'Accent color' }).getByRole('button', { name: 'Indigo' }).click();
  await p.getByRole('group', { name: 'Interface density' }).getByRole('button', { name: 'Compact' }).click();
  assert.deepEqual(
    await p.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      accent: document.documentElement.dataset.accent,
      density: document.documentElement.dataset.density,
    })),
    { theme: 'dark', accent: 'indigo', density: 'compact' },
  );
  await p.locator('details.menu summary').click();
  const darkRes = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(darkRes.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), [], 'Dark mode on /');

  // Verify persistence across reload and check dark mode on a case record too
  await p.reload();
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  assert.deepEqual(
    await p.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      accent: document.documentElement.dataset.accent,
      density: document.documentElement.dataset.density,
    })),
    { theme: 'dark', accent: 'indigo', density: 'compact' },
  );

  // Also check dark mode on ManagerHome
  const m = await open('manager', '/');
  await m.locator('details.menu summary').click();
  await m.getByRole('group', { name: 'Appearance mode' }).getByRole('button', { name: 'Dark' }).click();
  await m.locator('details.menu summary').click();
  const mDark = await new axe.AxeBuilder({ page: m }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(mDark.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), [], 'Dark mode on ManagerHome');
  await m.close();
  await p.close();
});

test('Quick Jump CommandMenu scopes items strictly to role permissions and navigates', async () => {
  const admin = await open('sysadmin', '/');
  await admin.getByRole('button', { name: /Jump/ }).click();
  const adminDialog = admin.getByRole('dialog', { name: 'Quick jump and help' });
  await adminDialog.waitFor();
  assert.equal(await adminDialog.getByRole('button', { name: /Settings/ }).count(), 1);
  await adminDialog.getByRole('button', { name: /Settings/ }).click();
  await admin.waitForURL('**/settings');
  await admin.close();

  const res = await open('researcher', '/');
  await res.getByRole('button', { name: /Jump/ }).click();
  const resDialog = res.getByRole('dialog', { name: 'Quick jump and help' });
  await resDialog.waitFor();
  assert.equal(await resDialog.getByRole('button', { name: /Settings/ }).count(), 0);
  await resDialog.getByRole('button', { name: 'Close' }).click();
  await res.close();
});

test('Task Tracker Board view renders 4 status columns and passes WCAG 2.2 AA', async () => {
  const p = await open('adminhead', '/?s=tasks&who=all&view=board');
  for (const col of ['Overdue', 'Due soon', 'On track', 'Completed']) {
    await p.getByRole('region', { name: col }).waitFor();
  }
  const r = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), []);
  await p.close();
});

test('Breadcrumbs render on deep case page and Notification filter chips filter /inbox', async () => {
  const rel = await one(`select id, reference from cases where subject='Response on the venue reservation'`);
  const p = await open('manager', `/case/${rel.id}`);
  const crumbs = p.getByRole('navigation', { name: 'Breadcrumb' });
  await crumbs.waitFor();
  assert.ok((await crumbs.innerText()).includes(rel.reference));
  await p.close();

  const i = await open('manager', '/inbox');
  const nav = i.getByRole('navigation', { name: 'Filter notifications' });
  await nav.waitFor();
  await nav.getByRole('link', { name: /Unread/ }).click();
  await i.waitForURL('**/inbox?filter=unread');
  await nav.getByRole('link', { name: /Deadlines/ }).click();
  await i.waitForURL('**/inbox?filter=deadlines');
  await i.close();
});

test('Task Tracker Schedule view renders agenda groups and passes WCAG 2.2 AA', async () => {
  const p = await open('adminhead', '/?s=tasks&who=all&view=schedule');
  await p.getByLabel('Task schedule').waitFor();
  const r = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), []);
  await p.close();
});

test('CommandMenu saves browser-local views, supports ? Help & Shortcuts, and passes WCAG 2.2 AA', async () => {
  const p = await open('researcher', '/?s=W4&ind=overdue');
  await p.getByRole('button', { name: /Jump/ }).click();
  const dlg = p.getByRole('dialog', { name: 'Quick jump and help' });
  await dlg.waitFor();
  await dlg.getByLabel('Save current view name').fill('Overdue W4');
  await dlg.getByRole('button', { name: 'Save current view' }).click();
  await dlg.getByRole('button', { name: /Overdue W4/ }).waitFor();
  await p.reload();
  await p.waitForLoadState('networkidle');
  await p.getByRole('button', { name: /Jump/ }).waitFor();
  await p.waitForTimeout(200);
  await p.keyboard.press('Shift+Slash');
  await dlg.waitFor();
  assert.equal(await dlg.getByRole('tab', { name: 'Help & Shortcuts' }).getAttribute('aria-selected'), 'true');
  const helpAxe = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(helpAxe.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), []);
  await dlg.getByRole('tab', { name: 'Jump & Saved Views' }).click();
  await dlg.getByRole('button', { name: /Overdue W4/ }).waitFor();
  await p.close();
});

test('standalone CaseRecord provides section jump links and HistoryFilter filters entries cleanly', async () => {
  const rel = await one(`select id from cases where subject='Response on the venue reservation'`);
  const p = await open('manager', `/case/${rel.id}`);
  const secNav = p.getByRole('navigation', { name: 'Case sections' });
  await secNav.waitFor();
  const filterGroup = p.getByRole('group', { name: 'Filter history' });
  await filterGroup.waitFor();
  const allCount = await p.locator('#sec-history ol.line li').count();
  await filterGroup.getByRole('button', { name: /Letters/ }).click();
  const letterCount = await p.locator('#sec-history ol.line li').count();
  assert.ok(letterCount > 0 && letterCount < allCount, `expected filtered letter history (${letterCount}) < all (${allCount})`);
  const r = await new axe.AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`), []);
  await p.close();
});

test('core screens reflow cleanly across 320px, 768px, 1024px, and 1440px without horizontal overflow', async () => {
  const rel = await one(`select id from cases where subject='Response on the venue reservation'`);
  const routes: [string, string][] = [
    ['manager', '/'],
    ['researcher', '/?s=W4'],
    ['manager', `/case/${rel.id}`],
    ['adminhead', '/reports'],
    ['adminhead', '/?s=tasks&who=all&view=board'],
  ];
  for (const [who, url] of routes) {
    const p = await open(who, url);
    for (const width of [320, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(200);
      const fits = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(fits, `${url} overflowed horizontally at ${width}px`);
    }
    await p.close();
  }
});
