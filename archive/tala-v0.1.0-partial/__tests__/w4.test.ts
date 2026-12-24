// The three correspondence scenarios, done by each role through the screens.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { act, done, open } from './helpers.ts';
after(done);
type To = { office: string; name: string }[];
async function intake(type: string, subject: string, reply = false) {
  const a = await open('adminhead', '/intake'); if (!await a.getByLabel('Service', { exact: true }).isVisible()) await a.getByText('Submit a new entry').click();
  await a.getByLabel('Service', { exact: true }).selectOption({ label: 'Communications & Correspondence' }); await a.getByLabel('Letter type').selectOption({ label: type }); await a.getByLabel('Subject').fill(subject); await a.getByLabel('Name of the requester').fill('Sample requester'); await a.getByLabel('How it arrived').selectOption({ label: 'Email' }); if (reply) await a.getByLabel('Is a reply required?').selectOption('yes');
  await a.getByRole('button', { name: 'Submit entry' }).click(); await a.getByText('Submitted. Records will check it').waitFor(); await a.close();
  const r = await open('records', '/intake'), row = r.locator('section[aria-label="Waiting to be registered"] li', { hasText: subject }).first(); const x = await act(row, 'Register', f => f.getByRole('checkbox').check()); await r.close(); assert.match(x.reference, /^LS-\d{4}-\d{4}$/); return x as { caseId: string; reference: string };
}
async function toRelease(id: string, to: To) {
  const h = await open('adminhead', `/case/${id}`); await act(h, 'Assign', f => f.getByLabel(/Michael Torres/).check()); await h.close();
  const p = await open('researcher', `/case/${id}`); await act(p, 'Instructions are clear'); await p.getByRole('link', { name: 'Write the letter' }).click(); await p.getByLabel('Body of the letter').waitFor();
  while (await p.getByLabel('Name on the letter').count() < to.length) await p.getByRole('button', { name: 'Add a recipient' }).click();
  for (const [i, t] of to.entries()) { await p.locator(`#o${i}`).selectOption({ label: t.office }); await p.locator(`#n${i}`).fill(t.name); }
  await p.getByLabel('Body of the letter').fill('This is a fictional letter written in a browser test.\n\nThank you.'); await p.getByRole('heading', { name: 'Preview, 1 page' }).waitFor();
  await p.getByRole('button', { name: 'Save and submit for review' }).click(); await p.waitForURL(`**/case/${id}`); await p.close();
  const a = await open('adminhead', `/case/${id}`); await act(a, 'Clear and initial'); await a.close();
  const m = await open('manager', `/case/${id}`); await act(m, 'Record signature'); await act(m, 'Signature recorded'); await m.close();
}
async function dispatch(id: string, more?: (p: Awaited<ReturnType<typeof open>>) => Promise<unknown>) {
  const p = await open('researcher', `/case/${id}/send`); await p.getByLabel('Carried by').selectOption({ label: 'James Mitchell, Liaison Officer' }); if (more) await more(p); await p.getByRole('button', { name: 'Create transmittal' }).click(); await p.waitForURL('**/slip/**'); const ref = (await p.locator('main').innerText()).match(/TR-\d{4}-\d{5}/)![0]; await p.close(); return ref;
}
async function receive(who: string, ref: string) {
  const p = await open(who, `/receive?ref=${ref}`); for (const x of await p.getByLabel(/Pages counted/).all()) await x.fill('1'); await p.getByRole('button', { name: 'Confirm receipt' }).click(); await p.locator('section', { has: p.getByRole('heading', { name: ref }) }).getByText(/is recorded as received|Already received/).waitFor(); await p.close();
}
async function finish(id: string) { const p = await open('researcher', `/case/${id}`); await act(p, 'Close the case'); await p.getByText(/^Closed on/).waitFor(); await p.close(); }

test('Scenario 10: endorsement to one office, from intake to closure', async () => {
  const { caseId: id } = await intake('Endorsement letter', 'Browser endorsement'); await toRelease(id, [{ office: 'Provincial Legal Office (PLO)', name: 'Provincial Legal Office' }]); const ref = await dispatch(id);
  const wrong = await open('receiver', `/receive?ref=${ref}`); await wrong.getByText('No package with that reference is addressed to your office').waitFor(); await wrong.close();
  await receive('plo', ref); const p = await open('researcher', `/case/${id}`); await act(p, 'Delivery confirmed'); await p.close(); await finish(id);
});
test('Scenario 11: one memorandum to three offices needs three receipts', async () => {
  const { caseId: id } = await intake('Memorandum', 'Browser memorandum'); await toRelease(id, [{ office: 'Provincial Legal Office (PLO)', name: 'PLO desk' }, { office: 'Provincial Admin Office', name: 'Admin desk' }, { office: 'Human Resources Office', name: 'HR desk' }]);
  const a = await dispatch(id), b = await dispatch(id, p => p.getByLabel(/to Admin desk/).check()), c = await dispatch(id, p => p.getByLabel(/to HR desk/).check()); await receive('plo', a); await receive('receiver', b);
  const p = await open('researcher', `/case/${id}`), box = p.locator('details.act', { has: p.locator('summary', { hasText: 'Delivery confirmed' }) }); await box.locator('summary').click(); await box.getByRole('button', { name: 'Delivery confirmed' }).click(); await box.getByRole('alert').getByText(/HR desk/).waitFor();
  await receive('hrreceiver', c); await p.reload({ waitUntil: 'networkidle' }); await act(p, 'Delivery confirmed'); await p.close(); await finish(id);
});
test('Scenario 09: response with a missing enclosure and a required reply', async () => {
  const { caseId: id } = await intake('Response letter', 'Browser response', true); await toRelease(id, [{ office: 'Outside addressee', name: 'Ms. Sample Addressee' }]);
  const ref = await dispatch(id, async p => { await p.getByRole('button', { name: 'Add an enclosure' }).click(); await p.getByLabel('Item', { exact: true }).fill('Sample table'); await p.getByLabel('Pages', { exact: true }).fill('3'); });
  const r = await open('records', `/case/${id}`), copy = async (fr: string, missing: boolean) => { await r.reload({ waitUntil: 'networkidle' }); const li = r.locator('section[aria-label="Paper"] li', { has: r.getByRole('link', { name: fr }) }); await li.getByText('Record signed receiving copy').click(); await li.getByLabel('Name on the signed receiving copy').fill('Ms. Sample Addressee'); await li.getByLabel('What the copy shows').fill('Signed copy'); const items = li.locator('fieldset'); for (const it of await items.all()) { if (missing && (await it.innerText()).includes('Sample table')) { await it.getByLabel('Missing or not accepted').check(); await it.getByLabel('Remarks').fill('Not in the envelope'); } else await it.getByLabel(/Pages counted/).fill((await it.innerText()).includes('(3 listed)') ? '3' : '1'); } const w = r.waitForResponse(x => x.url().includes('receiveCopy')); await li.getByRole('button', { name: 'Confirm receipt' }).click(); assert.ok((await w).ok()); await r.reload({ waitUntil: 'networkidle' }); };
  await copy(ref, true); await r.getByText('Received with problems').first().waitFor();
  const p = await open('researcher', `/case/${id}`); await act(p, 'Delivery confirmed'); await p.close();
  const again = await dispatch(id, async q => { await q.getByLabel('Send for action to an office, not as final delivery').check(); await q.getByLabel('This follows up a delivery with problems').selectOption({ index: 1 }); await q.getByLabel(/Sample table.*already on record/).check(); }); await copy(again, false);
  const q = await open('researcher', `/case/${id}`); await act(q, 'Resolve', async f => { await f.getByLabel('How it was resolved').selectOption('redelivered'); await f.getByLabel('Explanation').fill('The table arrived complete'); });
  const box = q.locator('details.act', { has: q.locator('summary', { hasText: 'Close the case' }) }); await box.locator('summary').click(); await box.getByRole('button', { name: 'Close the case' }).click(); await box.getByRole('alert').getByText(/reply/i).waitFor();
  await q.reload({ waitUntil: 'networkidle' }); await act(q, 'Reply received', f => f.getByLabel('Details').fill('Reply letter, one page'), 'Record'); await q.close(); await finish(id);
});
