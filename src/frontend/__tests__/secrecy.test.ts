// Service 6 over the web: a person who is not a member must get exactly what they would get if the case did not exist.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { asSystem, closePool } from '../../src/server/db.ts';
import { randomUUID } from 'node:crypto';
import { as, demo, done, get, post } from './helpers.ts';
after(async () => { await done(); await closePool(); });
const q = (sql: string, p: unknown[] = []) => asSystem(new Date(), tx => tx.q(sql, p));
const secret = await q(`select c.id, c.reference, c.subject from cases c where c.restricted order by reference`), NONE = randomUUID();
const outsiders: string[] = (await q(`select username from users u where username is not null and exists (select 1 from appointments a where a.user_id=u.id) and not exists (select 1 from case_members m join cases c on c.id=m.case_id where m.user_id=u.id)`)).map(x => x.username), insider = 'counsel';
const plain = (t: string) => t.replace(/"nonce":"[^"]*"/g, '').replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'U');
test('there is something to protect, and a member can open it', async () => { assert.equal(secret.length, 2); assert.ok(outsiders.includes('manager') && outsiders.includes('sysadmin') && outsiders.includes('hospital')); assert.equal((await get(insider, `/case/${secret[0].id}`)).status, 200); });
for (const who of outsiders) test(`${who}: links, files, search, counts, exports and notifications reveal nothing`, async () => {
  for (const c of secret) {
    const docs = await q('select id from documents where case_id=$1', [c.id]), files = await q('select id from files where case_id=$1', [c.id]), slips = await q('select id, reference from transmittals where case_id=$1', [c.id]);
    const pairs: [string, string, string][] = [[`/case/${c.id}`, `/case/${NONE}`, c.id], [`/case/${c.id}/send`, `/case/${NONE}/send`, c.id], [`/case/${c.id}/letter/new`, `/case/${NONE}/letter/new`, c.id], ...docs.map(d => [`/case/${c.id}/letter/${d.id}`, `/case/${NONE}/letter/${NONE}`, c.id] as [string, string, string]), ...files.map(f => [`/api/files/${f.id}`, `/api/files/${NONE}`, f.id] as [string, string, string]), ...slips.map(s => [`/slip/${s.id}`, `/slip/${NONE}`, s.id] as [string, string, string])];
    for (const [real, none] of pairs) { const a = await get(who, real), b = await get(who, none); assert.equal(a.status, 404, real); assert.equal(a.status, b.status); assert.ok(!a.text.includes(c.reference) && !a.text.includes(c.subject), real); assert.equal(plain(a.text), plain(b.text), `the two answers differ: ${real}`); }
    const fake = c.reference.slice(0, -1) + ((Number(c.reference.at(-1)) + 1) % 10);
    for (const u of ['/?s=W6&q=', '/?s=W4&q=', '/?s=tasks&who=all&q=', '/api/export/cases?q=', '/api/export/cases?s=W6&q=', '/api/export/tasks?who=all&q=', '/api/export/letters?period=all&q=']) { for (let i = 0; ; i++) { const a = await get(who, u + c.reference), b = await get(who, u + fake), x = plain(a.text.replaceAll(c.reference, 'REF')), y = plain(b.text.replaceAll(fake, 'REF')); assert.equal(a.status, b.status, u); if (x !== y && i < 4) continue; /* another test changed a total between the two requests; a leak would differ every time */ assert.equal(x, y, u); break; } }
    for (const u of ['/', '/?s=W6', '/?s=tasks&who=all&state=all', '/intake', '/letters?measure=created&period=all', '/letters?s=W6', '/reports', '/reports?s=W6', '/inbox', '/receive', '/settings?tab=activity', '/settings?tab=letter_type&key=LT15', '/api/export/cases', '/api/export/letters?period=all', '/api/export/tasks?who=all']) { const a = await get(who, u); for (const t of [c.reference, c.subject, c.id]) assert.ok(!a.text.includes(t), `${u} shows ${t}`); }
    for (const [cmd, body] of [['evidence.record', { key: 'evaluation', detail: 'test text', occurredOn: '2026-01-05' }], ['case.escalate', { reason: 'test reason' }], ['case.close', {}], ['case.member', { action: 'add', userId: NONE }], ['letter.save', { documentId: null, baseVersion: 0, letterType: 'LT15', body: 'x', paper: 'A4', subject: 'test', recipients: [{ officeId: NONE, name: 'x' }] }]] as [string, object][]) { const a = await post(who, cmd, { ...body, caseId: c.id }), b = await post(who, cmd, { ...body, caseId: NONE }); assert.deepEqual([a.status, a.body], [b.status, b.body], cmd); assert.ok(a.status >= 400); }
    const up = async (id: string) => { const r = await (await as(who)).request.post(`${process.env.BASE}/api/upload`, { headers: { origin: process.env.BASE! }, multipart: { caseId: id, file: { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') } } }); return [r.status(), await r.text()]; }; assert.deepEqual(await up(c.id), await up(NONE));
  }
});
test('nothing opens without signing in, and another site cannot send commands', async () => {
  for (const u of ['/api/export/cases', `/api/files/${NONE}`]) assert.equal((await fetch(process.env.BASE + u)).status, 401); for (const u of ['/', '/intake', '/settings', `/case/${secret[0].id}`]) { const r = await fetch(process.env.BASE + u, { redirect: 'manual' }), t = await r.text(); assert.ok(r.status === 307 || /\/login/.test(t), u); assert.ok(!t.includes(secret[0].reference)); }
  const r = await (await as('manager')).request.post(`${process.env.BASE}/api/do/case.close`, { data: { caseId: NONE }, headers: { origin: 'http://elsewhere.example', 'idempotency-key': 'x-1234567' } }); assert.equal(r.status(), 403); assert.ok(demo.accounts.length > 10);
  assert.equal((await get('manager', '/settings')).status, 404); assert.equal((await get('hospital', '/reports')).status, 404);
});
