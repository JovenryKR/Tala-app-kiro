// Drives the real commands as different people at chosen times. Used by the demo seed and by the tests.
import { randomUUID } from 'node:crypto';
import { asSystem, asVisitor, type Row } from '../src/server/db.ts';
import { QrInput, qrAct, qrView } from '../src/server/commands/logistics.ts';
import { loadActor, type Actor } from '../src/server/identity.ts';
import { run } from '../src/server/run.ts';
import { closureChecks, loadCase, stepChecks, type CaseModel } from '../src/server/model.ts';
import { asUser } from '../src/server/db.ts';
import { inspect, store } from '../src/server/files.ts';
import { manilaDate } from '../src/lib/time.ts';

export class Play {
  now: Date;
  offices = new Map<string, string>(); users = new Map<string, string>();
  constructor(now: Date) { this.now = now; }
  async init() {
    await asSystem(this.now, async tx => {
      for (const o of await tx.q('select key,id from offices')) this.offices.set(o.key, o.id);
      for (const u of await tx.q('select username,id from users where username is not null')) this.users.set(u.username, u.id);
    });
    return this;
  }
  office(k: string) { const o = this.offices.get(k); if (!o) throw new Error('no office ' + k); return o; }
  id(u: string) { const x = this.users.get(u); if (!x) throw new Error('no user ' + u); return x; }
  async actor(u: string): Promise<Actor> { const a = await asSystem(this.now, tx => loadActor(tx, this.id(u))); if (!a) throw new Error('no access: ' + u); return a; }
  at(iso: string) { this.now = new Date(iso); return this; }
  plus(minutes: number) { this.now = new Date(+this.now + minutes * 60_000); return this; }
  async do(who: string, cmd: string, input: unknown, key: string = randomUUID()): Promise<Row> { this.plus(1); return run(await this.actor(who), cmd, input, key, this.now); }
  model(id: string, asOf = this.now): Promise<CaseModel> { return asSystem(this.now, tx => loadCase(tx, id, asOf)); }
  checks(id: string) { return asSystem(this.now, async tx => { const m = await loadCase(tx, id); return { step: stepChecks(tx, m), close: closureChecks(tx, m) }; }); }

  async submit(who: string, service: string, letterType: string, subject: string, o: Row = {}) {
    return (await this.do(who, 'intake.submit', { service, letterType, subject, channel: 'instruction', originName: 'Sample requester', ...o })).intakeId as string;
  }
  async open(service: string, letterType: string, subject: string, o: Row & { by?: string; registrar?: string } = {}): Promise<string> {
    const { by = 'adminhead', registrar = 'records', ...rest } = o;
    const i = await this.submit(by, service, letterType, subject, rest);
    if (service === 'W2') await this.do('liaison', 'intake.receive', { intakeId: i, receivedAt: this.now.toISOString() });
    return (await this.do(registrar, 'intake.register', { intakeId: i, checked: true })).caseId;
  }
  async step(id: string) { return (await this.model(id)).current?.step_key as string | undefined; }
  async advance(who: string, id: string, outcome = 'done', note?: string) {
    const m = await this.model(id);
    return this.do(who, 'case.advance', { caseId: id, stepId: m.current!.id, outcome, ...(note ? { note } : {}) });
  }
  async assign(id: string, to: string[], by = 'adminhead', reason?: string) {
    const m = await this.model(id), t = m.tasks.find(x => x.step_instance_id === m.current!.id)!;
    return this.do(by, 'task.assign', { caseId: id, taskId: t.id, userIds: to.map(u => this.id(u)), ...(reason ? { reason } : {}) });
  }
  async write(who: string, id: string, letterType: string, body: string, to: { office: string; name: string }[], o: Row = {}) {
    const m = await this.model(id), l = o.documentId ? m.letters.find(x => x.id === o.documentId) : o.fresh ? undefined : m.letters.find(x => x.letter_type_key === letterType && !x.cancelled_at);
    const { fresh, ...rest } = o;
    return this.do(who, 'letter.save', { caseId: id, documentId: l?.id ?? null, baseVersion: l?.current.version ?? 0, letterType, body, paper: 'A4', subject: m.c.subject, recipients: to.map(r => ({ officeId: this.office(r.office), name: r.name })), ...rest });
  }
  async sign(who: string, id: string, o: Row = {}) {
    const l = (await this.model(id)).letters.filter(x => !x.cancelled_at && !x.signature).at(-1)!;
    return this.do(who, 'letter.sign', { caseId: id, versionId: l.current.id, signedOn: manilaDate(this.now), ...o });
  }
  async send(who: string, id: string, office: string, addressee: string, items: Row[], o: Row = {}) {
    return this.do(who, 'dispatch.create', { caseId: id, destinationId: this.office(office), addressee, carrierId: this.id('liaison'), purpose: 'release', items, ...o });
  }
  async letterItem(id: string, description = 'Signed letter') { const l = (await this.model(id)).letters.filter(x => !x.cancelled_at).at(-1)!; return { description, pages: l.render?.pages ?? 1, versionId: l.current.id }; }
  async receive(who: string, reference: string, change: (line: Row, i: number) => Row = l => l, key?: string) {
    const t = await asSystem(this.now, async tx => ({ t: await tx.one('select id, sealed from transmittals where reference=$1', [reference]), items: await tx.q('select ti.id, i.pages from transmittal_items ti join paper_items i on i.id=ti.item_id join transmittals t on t.id=ti.transmittal_id where t.reference=$1 order by ti.position', [reference]) }));
    const items = t.t!.sealed ? [{ id: t.t!.id, accepted: true, condition: 'good' }] : t.items.map((x, i) => change({ id: x.id, accepted: true, pages: x.pages, condition: 'good' }, i));
    return this.do(who, 'dispatch.receive', { reference, items }, key);
  }
  /** Another office confirms with the QR code on the slip. */
  async qr(reference: string, name: string, position: string, change: (line: Row, i: number) => Row = l => l) {
    this.plus(1); const t = await asSystem(this.now, tx => tx.one('select id, token, sealed from transmittals where reference=$1', [reference])), v = await asVisitor(this.now, c => qrView(c, t!.token));
    return asVisitor(this.now, c => qrAct(c, t!.token, QrInput.parse({ action: 'receive', name, position, items: v!.items.map((x, i) => change({ id: x.id, accepted: true, pages: x.pages, condition: 'good' }, i)) })));
  }
  async qrBack(reference: string, name: string, position: string, carriedBy: string, pick?: (i: number) => boolean) {
    this.plus(1); const t = await asSystem(this.now, tx => tx.one('select token from transmittals where reference=$1', [reference])), v = await asVisitor(this.now, c => qrView(c, t!.token));
    return asVisitor(this.now, c => qrAct(c, t!.token, QrInput.parse({ action: 'return', name, position, carriedBy, items: v!.items.filter((_, i) => !pick || pick(i)).map(x => x.id) })));
  }
  async back(who: string, id: string, reference: string, change: (line: Row, i: number) => Row = l => l) {
    const t = (await this.model(id)).transmittals.find(x => x.reference === reference)!, out = t.out.filter((x: Row) => !t.returning || t.returning.item_ids.includes(x.item_id));
    return this.do(who, 'dispatch.return', { caseId: id, transmittalId: t.id, items: t.sealed ? [change({ id: t.id, accepted: true, condition: 'good' }, 0)] : out.map((x: Row, i: number) => change({ id: x.id, accepted: true, pages: x.declared_pages, condition: 'good' }, i)) });
  }
  async copy(who: string, id: string, transmittalId: string, name: string) {
    const t = (await this.model(id)).transmittals.find(x => x.id === transmittalId)!;
    return this.do(who, 'dispatch.receiveCopy', { caseId: id, transmittalId, receiverName: name, proof: 'Receiving copy signed and stamped', items: t.sealed ? [{ id: t.id, accepted: true, condition: 'good' }] : t.items.map((x: Row) => ({ id: x.id, accepted: true, pages: x.declared_pages, condition: 'good' })) });
  }
  async evidence(who: string, id: string, key: string, detail = 'Sample reference on file', o: Row = {}) {
    return this.do(who, 'evidence.record', { caseId: id, key, detail, occurredOn: manilaDate(this.now), ...o });
  }
  async file(who: string, id: string, name = 'signed-copy.pdf', data = Buffer.from('%PDF-1.4\n% fictional scan ' + randomUUID()), replaces?: string) {
    const a = await this.actor(who), f = inspect(name, data), sha = await store.put(data);
    return asUser(a, this.now, async ctx => (await ctx.one(`insert into files(case_id,group_id,version,name,mime,size,sha256,purpose,created_at,created_by) values($1,coalesce((select group_id from files where id=$8),gen_random_uuid()),coalesce((select version+1 from files where id=$8),1),$2,$3,$4,$5,'attachment',$6,$7) returning id`, [id, f.name, f.mime, data.length, sha, this.now, a.id, replaces ?? null]))!.id as string);
  }
  /** Takes a W4 case from registration to a signed letter waiting for release. */
  async w4ToRelease(id: string, type: string, to: { office: string; name: string }[], drafter = 'researcher') {
    if (!(await this.model(id)).tasks[0].people.length) await this.assign(id, [drafter]);
    await this.advance(drafter, id);
    await this.write(drafter, id, type, 'This is a fictional letter for the TALA demonstration.\n\nIt contains no real person, office matter or case.', to);
    await this.advance(drafter, id); await this.advance('adminhead', id);
    await this.sign('manager', id); await this.advance('manager', id);
  }
}
