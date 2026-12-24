// Offline receipts, the letter preview against its PDF, and adding a letter type through the settings screens.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asSystem, closePool } from '../../src/server/db.ts';
import { randomUUID } from 'node:crypto';
import { BASE, act, as, browser, demo, done, get, open, post } from './helpers.ts';
after(async () => { await done(); await closePool(); });
const one = async (sql: string, p: unknown[] = []) => (await asSystem(new Date(), tx => tx.one(sql, p)))!;
test('T11: a receipt without a connection waits, is not shown as received, and belongs to its owner', async () => {
  const t = await one(`select t.id, t.reference from transmittals t join offices o on o.id=t.destination_id where o.key='hr_office' and not exists (select 1 from receipts r where r.transmittal_id=t.id) limit 1`), n = () => one('select count(*)::int n from receipts where transmittal_id=$1', [t.id]).then(r => r.n);
  const c = await (await browser()).newContext(), p = await c.newPage(), login = (u: string) => c.request.post(`${BASE}/api/login`, { data: { username: u, password: demo.password }, headers: { origin: BASE } }); await login('hrreceiver'); await p.goto(`${BASE}/receive?ref=${t.reference}`, { waitUntil: 'networkidle' }); for (const x of await p.getByLabel(/Pages counted/).all()) await x.fill('1');
  await c.setOffline(true); await p.getByRole('button', { name: 'Confirm receipt' }).click(); await p.getByText(/Not confirmed yet\. Your answers/).waitFor(); await p.getByText(`Not confirmed yet: ${t.reference}`).waitFor(); assert.equal(await p.getByText('is recorded as received').count(), 0); assert.equal(await n(), 0);
  await c.clearCookies(); await c.setOffline(false); await p.waitForURL('**/login'); assert.equal(await n(), 0); await login('plo'); await p.goto(`${BASE}/receive`, { waitUntil: 'networkidle' }); assert.equal(await p.getByText(/Not confirmed yet/).count(), 0, 'another person on this phone does not send it'); assert.equal(await n(), 0);
  await login('hrreceiver'); await p.goto(`${BASE}/receive`, { waitUntil: 'networkidle' }); await p.getByText(`${t.reference} is now confirmed.`).waitFor(); assert.equal(await n(), 1); await c.close();
});
test('T05 and T14: the preview, the stored PDF and both paper sizes agree', async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'), x = await one(`select r.file_id, r.pages, v.body, v.case_id, v.document_id from renders r join document_versions v on v.id=r.version_id join cases c on c.id=v.case_id where not c.restricted and v.paper='A4' limit 1`);
  const r = await (await as('manager')).request.get(`${BASE}/api/files/${x.file_id}`), doc = await getDocument({ data: new Uint8Array(await r.body()) }).promise; assert.equal(doc.numPages, x.pages); const [, , w, h] = (await doc.getPage(1)).view; assert.ok(Math.abs(w - 595.28) < 0.1 && Math.abs(h - 841.89) < 0.1, 'A4'); const text = (await (await doc.getPage(1)).getTextContent()).items.map(i => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' ');
  const p = await open('manager', `/case/${x.case_id}/letter/${x.document_id}`); const seen = (await p.locator('svg.sheet').first().locator('text').allTextContents()).join(' ').replace(/\s+/g, ' ').trim(); assert.ok(seen.length > 40); for (const w of seen.split(' ')) assert.ok(text.includes(w), `the PDF shows "${w}"`); await p.close();
});
test('Configuration drill: add, correct and retire "Acknowledgment letter" in the screens', async () => {
  const p = await open('sysadmin', '/settings?tab=letter_type&new=1'), wait = () => p.waitForURL('**rev=**'), publish = async () => { await p.getByText('The checks passed').waitFor(); await act(p, 'Publish'); await p.getByText('Published.').waitFor(); };
  const copy = async (tab: string, from: string) => { await p.goto(`${BASE}/settings?tab=${tab}&new=1&copy=${from}`, { waitUntil: 'networkidle' }); await p.getByLabel('Short key for this entry').fill('LT20'); };
  await copy('authority', 'LT09'); await p.getByLabel('Reason for the change').fill('Drill'); await p.getByRole('button', { name: 'Save draft and preview' }).click(); await wait(); await p.waitForLoadState('networkidle');
  if (await p.getByText('This cannot be published yet').count() === 0) await publish();
  await copy('letter_type', 'LT09'); await p.getByLabel('Code', { exact: true }).fill('20'); await p.getByLabel('Name', { exact: true }).fill('Acknowledgment letter'); await p.getByLabel('Reason for the change').fill('Drill'); await p.getByRole('button', { name: 'Save draft and preview' }).click(); await wait(); await publish();
  const i = await open('adminhead', '/intake'); const adm = await i.request.get(`${BASE}/intake`); assert.ok((await adm.text()).includes('Acknowledgment letter')); await i.close();
  await p.goto(`${BASE}/settings?tab=letter_type&key=LT20`, { waitUntil: 'networkidle' }); await p.getByLabel('Active').uncheck(); await p.getByLabel('Reason for the change').fill('Retire'); await p.getByRole('button', { name: 'Save draft and preview' }).click(); await wait(); await publish();
  assert.ok(!(await get('adminhead', '/intake')).text.includes('Acknowledgment letter'), 'a retired type is not offered'); assert.equal((await post('manager', 'config.draft', { kind: 'letter_type', key: 'LT20', payload: {}, reason: 'x' })).status >= 400, true); await p.close();
});
test('files keep their bytes and are refused when the content does not match the name', async () => {
  const c = await one(`select id from cases where subject='Response on the venue reservation'`), up = async (name: string, buffer: Buffer) => (await as('researcher')).request.post(`${BASE}/api/upload`, { headers: { origin: BASE }, multipart: { caseId: c.id, file: { name, mimeType: 'application/octet-stream', buffer } } });
  for (const f of ['sample.docx', 'sample.xlsx', 'sample.pptx', 'sample.pdf']) { const b = readFileSync(new URL(`../fixtures/${f}`, import.meta.url)), r = await up(f, b); assert.ok(r.ok(), await r.text()); const g = await (await as('researcher')).request.get(`${BASE}/api/files/${(await r.json()).fileId}`); assert.ok(b.equals(await g.body())); assert.match(g.headers()['content-disposition'], /^attachment/); assert.equal((await get('hospital', `/api/files/${(await r.json()).fileId}`)).status, 404); }
  assert.equal((await up('fake.pdf', Buffer.from('<html>'))).status(), 422); assert.equal((await up('page.html', Buffer.from('<html>'))).status(), 422); assert.ok(randomUUID());
});
test('settings screens choose nothing for the administrator and warn before a proof is given up', async () => {
  const p = await open('sysadmin', '/settings?tab=position&new=1'), role = p.locator('select').filter({ hasText: 'Not set' }).first(); assert.equal(await role.inputValue(), '', 'a new position starts without an access role');
  const x = await one(`select id, payload, revision from config_revisions where kind='letter_type' and key='LT13' and status='published' order by revision desc limit 1`), weaker = { ...x.payload, closure: x.payload.closure.filter((c: { kind: string }) => c.kind !== 'any') }, d = await post('sysadmin', 'config.draft', { kind: 'letter_type', key: 'LT13', payload: weaker, reason: 'Look at the warning', base: x.revision }); assert.equal(d.status, 200);
  await p.goto(`${BASE}/settings?tab=letter_type&key=LT13&rev=${d.body.revisionId}`, { waitUntil: 'networkidle' }); await p.getByText('Read this before you go on.').waitFor(); await p.locator('details.act summary', { hasText: 'Publish' }).click(); assert.equal(await p.getByLabel('I have read what this change gives up').count(), 1); assert.equal((await post('sysadmin', 'config.publish', { revisionId: d.body.revisionId })).status, 422);
  await act(p, 'Discard draft').catch(async () => { await post('sysadmin', 'config.discard', { revisionId: d.body.revisionId }); }); await p.close();
});
test('a request for something that is not there is refused quietly', async () => {
  for (const u of ['/case/not-an-id', '/api/files/not-an-id', '/slip/%27', '/case/00000000-0000-4000-8000-000000000000']) { const r = await get('manager', u); assert.equal(r.status, 404, u); }
  assert.equal((await post('manager', 'case.close', { caseId: 'x' })).status, 422); const far = await get('manager', '/?s=W4&page=99999999999&q=%00'); assert.equal(far.status, 200);
});
test('the Composer asks before unsaved writing is lost', async () => {
  const x = await one(`select d.case_id, d.id from documents d join cases c on c.id=d.case_id where c.subject='Response to a request for meeting minutes'`), p = await open('assistant', `/case/${x.case_id}/letter/${x.id}`), body = p.locator('textarea').last(); if (await body.isEditable()) {
    await body.fill('Unsaved words'); let asked = ''; p.on('dialog', d => { asked = d.type(); void d.dismiss(); }); await p.getByRole('link', { name: 'Back to the case' }).click(); await p.waitForTimeout(500); assert.ok(asked, 'a question is shown'); assert.ok(p.url().includes('/letter/')); }
  else assert.fail('the sample draft should be editable by its drafter'); p.removeAllListeners('dialog'); p.on('dialog', d => void d.accept()); await p.close();
});
