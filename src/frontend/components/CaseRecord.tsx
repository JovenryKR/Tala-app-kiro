import Link from 'next/link';
import type { Ctx, Row } from '../server/db.ts';
import { CLOSE, activeLetters, applicable, closureChecks, evidenceOptions, factValue, loadCase, stepChecks, stepOf, type Check } from '../server/model.ts';
import { canReadVersion, canUpload, level } from '../server/access.ts';
import { MEMBER_ROLES, SUPERVISORS, assigner, hasRole, holders } from '../server/identity.ts';
import { DRAFTERS, clearRoles, clearing, released } from '../server/commands/letters.ts';
import { SENDERS } from '../server/commands/logistics.ts';
import * as Q from '../server/queries.ts';
import { ROLE_NAMES, type Role } from '../server/schema.ts';
import { addWorkingDays, manilaDate, shortDate, stamp, timeliness } from '../lib/time.ts';
import { STATUS, describe, tone } from '../web/words.ts';
import { ActionForm, type Field } from './ActionForm.tsx';
import { ReceiveForm } from './ReceiveForm.tsx';
import { ReturnForm } from './ReturnForm.tsx';
import { PaperTrail } from './PaperTrail.tsx';
import { AddFile } from './Small.tsx';
import { Icon } from './icons.tsx';
import { HistoryFilter, type HistoryGroup } from './HistoryFilter.tsx';

const historyGroup = (type: string): HistoryGroup => /^letter\./.test(type) ? 'letters' : /^(package|deficiency)\./.test(type) ? 'paper' : /^(task|deadline)\./.test(type) ? 'tasks' : 'workflow';

const T: Record<string, string> = { in_transit: 'In transit', received: 'Received', received_with_deficiencies: 'Received with problems', recalled: 'Recalled' };
const reasonField: Field = { name: 'reason', label: 'Reason', type: 'text', required: true };
const Checks = ({ list }: { list: Check[] }) => <ul className="checks">{list.map((c, i) => <li key={i} className={c.ok ? 'y' : 'n'}><Icon name={c.ok ? 'yes' : 'no'} size={20} /><span>{c.label}<small>{c.ok ? 'Done. ' : 'Still needed. '}{c.note}</small></span></li>)}</ul>;

/** Everything about one case. The caller has not checked access yet: loadRecord does. */
export async function loadRecord(ctx: Ctx, id: string, at: Date) {
  let m = await loadCase(ctx, id, at); const lv = level(ctx, m), past = at < ctx.now, today = manilaDate(at), r = m.c.restricted as boolean;
  const people = async (roles: readonly Role[]) => (await holders(ctx, roles, m.c.service_key, m.c.id, r)).map(h => ({ value: h.id, label: `${h.display_name}, ${ctx.cfg.get('position', h.position_key).title}` }));
  const superv = hasRole(ctx.actor, r ? ['manager', 'admin_head', 'counsel'] : SUPERVISORS, m.c.service_key), acting = !past && lv !== 'status', assigns = !!assigner(ctx.actor, r ? ['manager', 'admin_head', 'counsel'] : SUPERVISORS, m.c.service_key);
  const openTasks = await Promise.all(m.tasks.filter(t => t.status === 'open').map(async t => ({ ...t, eligible: assigns && acting ? await people(t.roles) : [] } as Row)));
  const files = lv === 'status' ? [] : (await ctx.q(`select f.*, u.display_name by_name from files f join users u on u.id=f.created_by where f.case_id=$1 and f.purpose='attachment' and f.created_at <= $2 order by f.group_id, f.version desc`, [id, at])).filter((f, i, a) => a.findIndex(x => x.group_id === f.group_id) === i).filter(f => lv === 'full' || f.created_by === ctx.actor.id || hasRole(ctx.actor, ['records']));
  const hasAcc = new Map((await ctx.q('select id, key, has_accounts from offices')).map(o => [o.id, ctx.cfg.signsIn(o as { key: string; has_accounts: boolean })]));
  let events = await Q.history(ctx, id, at);
  if (lv === 'status') events = events.filter(e => /^(case\.(registered|closed|reopened|cancelled)|step\.|package\.)/.test(e.type)).map(e => ({ ...e, data: { ...e.data, note: null } }));
  let stepNeeds = stepChecks(ctx, m);
  if (lv === 'status') { // a requesting office sees the status, never what staff wrote for each other
    events = events.map(e => ({ ...e, data: { ...e.data, reason: null, problems: [] } })); stepNeeds = stepNeeds.map(c => ({ ...c, note: '' }));
    m = { ...m, hold: m.hold && { ...m.hold, reason: '' }, escalations: [], statusRow: { ...m.statusRow, reason: null }, current: m.current && { ...m.current, entry_note: null } } as typeof m;
  }
  return { m, at, lv, past, today, superv, assigns, acting, openTasks, files, events, hasAcc, members: superv && r && acting ? await people(MEMBER_ROLES).then(async () => (await holders(ctx, MEMBER_ROLES, m.c.service_key)).map(h => ({ value: h.id, label: h.display_name }))) : [], everyone: assigns && acting ? await people([...MEMBER_ROLES, ...(r ? [] : ['liaison' as const])]) : [], stepNeeds, closing: closureChecks(ctx, m), counted: activeLetters(ctx, m).map(l => l.id), ctx };
}
export function CaseRecord({ d, standalone = false }: { d: Awaited<ReturnType<typeof loadRecord>>; standalone?: boolean }) {
  const { m, ctx, past, today, lv, superv, assigns } = d, c = m.c, id = c.id as string, svc = c.service_key as string, role = (r: readonly Role[]) => hasRole(ctx.actor, r, svc), live = m.status === 'open' && !past, cal = ctx.cfg.asOf(d.at).calendar;
  const cur = m.current, step = cur && stepOf(m, cur.step_key), task = cur && m.tasks.find(t => t.step_instance_id === cur.id), mine = task && (!task.people.length || task.people.some((p: Row) => p.id === ctx.actor.id));
  const can = live && step && role(step.roles) && mine, due = m.tasks.filter(t => t.status === 'open' && t.mandatory && t.due_on).map(t => t.due_on as string).sort()[0] ?? null;
  const tl = timeliness(due, m.status === 'on_hold' ? manilaDate(m.statusRow.valid_from) : today, cal), label = m.status === 'closed' ? (m.statusRow.on_time ? 'Completed on time' : 'Completed late') : m.status === 'cancelled' ? 'Cancelled' : { overdue: 'Overdue', due_soon: 'Due soon', on_track: 'On track', none: 'No deadline' }[tl];
  const transit = m.transmittals.filter(t => t.state === 'in_transit'), letters = m.letters.filter(l => lv === 'full' || l.versions.some((v: Row) => v.clearances.length)), opts = live ? evidenceOptions(m, today, cal).filter(e => role(e.req.roles)) : [];
  const vers = m.letters.filter(l => d.counted.includes(l.id)).map(l => l.current.id), steps = applicable(m), firstClear = steps.findIndex(s => clearing(m).some(x => x.key === s.key)), curIdx = cur ? steps.findIndex(s => s.key === cur.step_key) : -1;
  return <div className="stack">
    {standalone && lv !== 'status' && (
      <nav className="chips noprint" aria-label="Case sections">
        <a href="#sec-action">Current action</a>
        <a href="#sec-closure">Closure checklist</a>
        <a href="#sec-letters">Letters &amp; files</a>
        <a href="#paper">Paper</a>
        {d.acting && <a href="#sec-actions">Tasks &amp; actions</a>}
        <a href="#sec-history">History</a>
      </nav>
    )}
    <dl className="facts">
      <div><dt>Reference</dt><dd>{c.reference}</dd></div><div><dt>Status</dt><dd>{STATUS[m.status]} <span className={`tag ${tone(label)}`}>{label}</span></dd></div><div><dt>Due</dt><dd>{m.status === 'open' || m.status === 'on_hold' ? shortDate(due) : shortDate(manilaDate(m.statusRow.valid_from))}</dd></div>
      <div><dt>Owner</dt><dd>{m.owner?.display_name ?? 'Not assigned yet'}</dd></div><div><dt>Letter type and version</dt><dd>{m.type.name}{m.letters.length ? `, version ${(m.letters.find(l => l.letter_type_key === c.letter_type_key) ?? m.letters[0]).current.version}` : ', nothing written yet'}</dd></div><div><dt>From</dt><dd>{c.origin_name}</dd></div>
      <div><dt>Paper held by</dt><dd>{[...new Set(m.items.map(i => i.holder))].join('; ') || 'No paper recorded'}</dd></div><div><dt>Destination</dt><dd>{transit.length ? transit.map(t => `${t.destination} (in transit, ${t.reference})`).join('; ') : [...new Set(m.letters.filter(l => !l.cancelled_at).flatMap(l => l.current.content.recipients.map(r => r.name)))].join('; ') || 'Not set yet'}</dd></div>
    </dl>
    {c.restricted && <p className="msg info"><strong>Restricted case.</strong> Members: {m.members.map(x => x.name).join(', ')}.</p>}
    {m.hold && <p className="msg warn">On hold since {shortDate(manilaDate(m.hold.valid_from))}. {m.hold.reason}</p>}
    {m.escalations.map(e => <div key={e.id} className="msg warn row"><span className="grow">Escalated: {e.reason}</span>{superv && !past && ['open', 'on_hold'].includes(m.status) && <ActionForm command="case.deescalate" label="Settle" fixed={{ caseId: id, escalationId: e.id }} fields={[{ name: 'note', label: 'What was done', type: 'text', required: true }]} />}</div>)}

    <div className="two">
      <section id={standalone ? 'sec-action' : undefined} className="box now" aria-label="Current action"><h3>{cur ? 'Current action' : 'Finished'}</h3>
        {cur && step ? <>
          <p><strong>{step.name}</strong></p><p className="sm">{task?.people.length ? `Assigned to ${task.people.map((p: Row) => p.name).join(', ')}` : `Unassigned. For: ${step.roles.map(r => ROLE_NAMES[r]).join(', ')}`}. Due {shortDate(task?.due_on ?? null)}.</p>
          {cur.entry !== 'advance' && cur.entry_note && <p className="msg warn">{cur.entry === 'return' ? 'Sent back' : 'Reopened'}: {cur.entry_note}</p>}
          {step.help && <p className="sm mut">{step.help}</p>}
          {cur.step_key !== CLOSE && d.stepNeeds.length > 0 && <Checks list={d.stepNeeds} />}
          {can && lv !== 'status' && step.kind === 'draft' && role(DRAFTERS) && <div><Link className="btn" href={`/case/${id}/letter/${m.letters.find(l => !l.cancelled_at)?.id ?? 'new'}`}>{m.letters.some(l => !l.cancelled_at) ? 'Open the letter' : 'Write the letter'}</Link></div>}
          {can && (cur.step_key === CLOSE ? <ActionForm command="case.close" label="Close the case" primary fixed={{ caseId: id }} fields={[{ name: 'note', label: 'Closing note', type: 'text' }]} submit="Close the case" />
            : <div className="row">{step.outcomes.map((o, i) => <ActionForm key={o.key} command="case.advance" label={o.label} primary={i === 0} submit={o.label} fixed={{ caseId: id, stepId: cur.id, outcome: o.key, ...(o.clears ? { versions: vers } : {}) }} fields={[{ name: 'note', label: 'Note', type: 'textarea', required: o.noteRequired }]} />)}</div>)}
          {!can && live && <p className="sm mut">{role(step.roles) ? 'This step is assigned to someone else.' : `This step belongs to: ${step.roles.map(r => ROLE_NAMES[r]).join(', ')}.`}</p>}
        </> : <p>{STATUS[m.status]} on {stamp(m.statusRow.valid_from)} by {m.statusRow.by_name}. {m.statusRow.reason}</p>}
      </section>
      <section className="box" aria-label="Route"><h3>Route</h3><ol className="route">
        {steps.map(s => { const done = m.steps.filter(x => x.step_key === s.key && x.completed_at && x.outcome !== 'return').at(-1), here = cur?.step_key === s.key, passed = done && (curIdx < 0 || steps.indexOf(s) < curIdx); return <li key={s.key} className={here ? 'c' : passed ? 'd' : ''} aria-current={here ? 'step' : undefined}><span>{s.name}<small>{s.roles.map(r => ROLE_NAMES[r]).join(' or ')}{passed ? `. Done by ${done.by_name}` : ''}</small></span><small className="num">{here ? 'Now' : passed ? shortDate(manilaDate(done.completed_at)) : ''}</small></li>; })}
        <li className={cur?.step_key === CLOSE ? 'c' : m.status === 'closed' ? 'd' : ''} aria-current={cur?.step_key === CLOSE ? 'step' : undefined}><span>Check evidence and close</span><small>{m.status === 'closed' ? shortDate(manilaDate(m.statusRow.valid_from)) : cur?.step_key === CLOSE ? 'Now' : ''}</small></li></ol></section>
    </div>

    {lv !== 'status' && <div className="two">
      <section id={standalone ? 'sec-closure' : undefined} className="box" aria-label="Closure checklist"><h3>Closure checklist</h3><Checks list={d.closing} />
        {opts.length > 0 && <div className="stack" style={{ gap: 8 }}><h3>Record evidence</h3><div className="row">{opts.map(({ req, blocked }) => blocked ? <span key={req.key} className="sm mut">{req.label}: {blocked}</span> : <ActionForm key={req.key} command="evidence.record" label={req.label} submit="Record" caseId={id} fixed={{ caseId: id, key: req.key }} fields={[
          ...(req.outcomes ? [{ name: 'outcome', label: 'Result', type: 'select' as const, required: true, options: req.outcomes.map(o => ({ value: o, label: o })) }] : []), { name: 'detail', label: 'Details', type: 'textarea', required: true, hint: 'Reference number, who gave it and what it shows' }, { name: 'occurredOn', label: 'Date it happened', type: 'date', required: true, value: today, max: today }, { name: 'fileId', label: 'Scan or file', type: 'file', required: req.needsFile }]} />)}</div></div>}
        {m.route.facts.map(f => <div key={f.key} className="row"><span className="grow sm"><strong>{f.label}</strong> {f.options.find(o => o.value === factValue(m, f.key))?.label}</span>{live && role(f.roles) && <ActionForm command="case.fact" label="Change" fixed={{ caseId: id, key: f.key }} fields={[{ name: 'value', label: f.label, type: 'select', required: true, options: f.options }, { name: 'note', label: 'Basis', type: 'text', required: true }]} />}</div>)}
        {m.evidence.length > 0 && <details><summary>Evidence on file ({m.evidence.length})</summary><ul className="plain">{m.evidence.map(e => <li key={e.id}><strong>{e.label}</strong>{e.outcome && `: ${e.outcome}`}<p>{e.detail}</p><small className="mut">{shortDate(e.occurred_on)}, recorded by {e.by_name}. {e.file_id && lv === 'full' && <a href={`/api/files/${e.file_id}`}>{e.file_name}</a>}</small>{live && (superv || e.by_user === ctx.actor.id) && <ActionForm command="evidence.void" label="Withdraw" danger fixed={{ caseId: id, evidenceId: e.id }} fields={[reasonField]} />}</li>)}</ul></details>}
      </section>
      <section id={standalone ? 'sec-letters' : undefined} className="box" aria-label="Letters"><h3>Letters</h3>
        {letters.length ? <ul className="plain">{letters.map(l => { const v = l.current, needFile = ctx.cfg.find('authority', l.letter_type_key)?.payload, signStep = m.route.steps.some(s => s.kind === 'signature'), canSign = live && !l.cancelled_at && l.cleared && !l.signature && needFile && role(needFile.recordedBy) && (!signStep || step?.kind === 'signature' || curIdx > steps.findIndex(s => s.kind === 'signature')); return <li key={l.id} className="stack" style={{ gap: 6 }}>
          <div className="row">{canReadVersion(ctx, m, l, v.id) ? <Link href={`/case/${id}/letter/${l.id}${past ? `?v=${v.id}&asof=${today}` : ''}`}><strong>{l.title}</strong></Link> : <strong>{l.title}</strong>}<span className="sm">version {v.version}, {v.paper === 'LONG' ? 'Long' : v.paper}</span><span className={`tag ${l.cancelled_at ? 'late' : l.signature || l.cleared ? 'ok' : l.returned ? 'soon' : ''}`}>{l.cancelled_at ? 'Cancelled' : released(m, l) ? 'Released' : l.signature ? 'Signed' : l.cleared ? 'Cleared' : l.returned ? 'Returned' : 'Draft'}</span></div>
          <p className="sm mut">{v.content.subject}. To {v.content.recipients.map(r => r.name).join(', ')}.{l.signature && ` Signed by ${l.signature.signatory_name} on ${shortDate(l.signature.signed_on)}.`}</p>
          <div className="row">{l.render && <a className="btn" href={`/api/files/${l.render.file_id}`} target="_blank" rel="noreferrer">Print PDF</a>}
            {canSign && <ActionForm command="letter.sign" label="Record signature" primary caseId={id} fixed={{ caseId: id, versionId: v.id }} fields={[{ name: 'signedOn', label: `Date ${v.content.signatory.name} signed the paper`, type: 'date', required: true, value: today, max: today }, ...(needFile.needsFile ? [{ name: 'fileId', label: 'Scan of the signed copy', type: 'file' as const, required: true }] : [])]} />}
            {live && !l.cancelled_at && !l.cleared && d.counted.includes(l.id) && role(clearRoles(m)) && v.created_by !== ctx.actor.id && (firstClear < 0 || curIdx < 0 || curIdx > firstClear || (curIdx === firstClear && !steps[curIdx].outcomes.some(o => o.clears))) && <ActionForm command="letter.clear" label={`Clear version ${v.version}`} fixed={{ caseId: id, versionId: v.id }} fields={[{ name: 'note', label: 'Note', type: 'text' }]} />}
            {live && !l.cancelled_at && !released(m, l) && role(l.signature ? SUPERVISORS : [...DRAFTERS, ...SUPERVISORS]) && <ActionForm command="letter.cancel" label="Cancel letter" danger fixed={{ caseId: id, documentId: l.id }} fields={[reasonField]} />}</div></li>; })}</ul> : <p className="mut">No letter has been written.</p>}
        {live && role(DRAFTERS) && <div><Link className="btn" href={`/case/${id}/letter/new`}>Write {m.letters.length ? 'another' : 'a'} letter</Link></div>}
        <h3>Files</h3>{d.files.length ? <ul className="plain">{d.files.map(f => <li key={f.id} className="row"><span className="grow">{lv === 'full' || f.created_by === ctx.actor.id || role(['records']) ? <a href={`/api/files/${f.id}`}>{f.name}</a> : f.name} <small className="mut">version {f.version}, {f.by_name}</small></span>{live && canUpload(ctx, m) && <AddFile caseId={id} replaces={f.id} label="Add newer version" />}</li>)}</ul> : <p className="mut">No files.</p>}
        {live && canUpload(ctx, m) && <AddFile caseId={id} label="Add a file" />}
      </section>
    </div>}
    {lv === 'status' && letters.length > 0 && <section className="box"><h3>Letters</h3><ul className="plain">{letters.map(l => <li key={l.id}>{canReadVersion(ctx, m, l, l.current.id) ? <Link href={`/case/${id}/letter/${l.id}${past ? `?v=${l.current.id}&asof=${today}` : ''}`}>{l.title}, version {l.current.version}</Link> : `${l.title}, version ${l.current.version}`}</li>)}</ul></section>}

    {lv !== 'status' && <section className="box" aria-label="Paper" id={standalone ? 'paper' : undefined}><div className="row"><h3 className="grow">Paper and hand-offs</h3>{live && role(SENDERS) && <Link className="btn" href={`/case/${id}/send`}>Send paper</Link>}</div>
      <PaperTrail m={m} />
      {m.items.length > 0 && <ul className="plain">{m.items.map(i => <li key={i.id}><strong>{i.description}</strong>, {i.pages} {i.pages === 1 ? 'page' : 'pages'}. {i.transit ? <><span className="tag soon">In transit</span> on {i.transit.reference} to {i.transit.destination}. Last confirmed holder: {i.holder}</> : <>Held by {i.holder} since {stamp(i.since)}</>}</li>)}</ul>}
      {m.transmittals.length > 0 && <ul className="plain">{m.transmittals.map(t => <li key={t.id} className="stack" style={{ gap: 6 }}><div className="row"><Link href={`/slip/${t.id}`}><strong>{t.reference}</strong></Link><span className={`tag ${t.state === 'received' ? 'ok' : t.state === 'recalled' ? '' : 'soon'}`}>{T[t.state]}</span><span className="sm">to {t.destination}, for {t.addressee}. Carried by {t.carrier_name}. Sent {stamp(t.dispatched_at)}.{t.receipt && ` Received by ${t.receipt.receiver_name}, ${stamp(t.receipt.received_at)}.`}</span></div>
        {t.returning && <p className="msg info">On its way back since {stamp(t.returning.sent_at)}. Handed over by {t.returning.sent_name}, {t.returning.sent_position}. Carried by {t.returning.carried_by}.</p>}
        {t.out.length > 0 && !past && role(SENDERS) && <details className="act"><summary className={t.returning ? 'btn pri' : 'btn'}>Record the return to HDMP</summary><ReturnForm key={t.returning?.id ?? t.id} caseId={id} transmittalId={t.id} reference={t.reference} sealed={t.sealed} told={!!t.returning} items={t.sealed ? [{ id: t.id, description: 'Sealed envelope', pages: null }] : t.out.filter((x: Row) => !t.returning || t.returning.item_ids.includes(x.item_id)).map((x: Row) => ({ id: x.id, description: x.description, pages: x.declared_pages }))} /></details>}
        {t.state === 'in_transit' && !past && m.status !== 'closed' && <div className="row">{!d.hasAcc.get(t.destination_id) && role(['records', 'researcher', 'liaison', 'counsel', 'admin_head']) && <details className="act"><summary className="btn">Record signed receiving copy</summary><ReceiveForm reference={t.reference} sealed={t.sealed} items={t.sealed ? [{ id: t.id, description: 'Sealed envelope', pages: null }] : t.items.map((x: Row) => ({ id: x.id, description: x.description, pages: x.declared_pages }))} copy={{ caseId: id, transmittalId: t.id }} /></details>}
          {(t.dispatched_by === ctx.actor.id || role(SUPERVISORS)) && <ActionForm command="dispatch.recall" label="Recall" fixed={{ caseId: id, transmittalId: t.id }} fields={[reasonField]} />}</div>}</li>)}</ul>}
      {!m.items.length && !m.transmittals.length && <p className="mut">No paper has been recorded for this case.</p>}
      {m.deficiencies.length > 0 && <><h3>Deficiencies</h3><ul className="plain">{m.deficiencies.map(x => <li key={x.id} className="stack" style={{ gap: 6 }}><span><span className={`tag ${x.resolved_at ? 'ok' : 'late'}`}>{x.resolved_at ? 'Resolved' : 'Open'}</span> {x.description} {x.resolved_at && <small className="mut">{x.note} ({x.resolved_by_name})</small>}</span>{!x.resolved_at && live && <ActionForm command="deficiency.resolve" label="Resolve" fixed={{ caseId: id, deficiencyId: x.id }} fields={[{ name: 'resolution', label: 'How it was resolved', type: 'select', required: true, options: [{ value: 'redelivered', label: 'Sent again and received in good order' }, { value: 'settled', label: 'Settled (reported by staff, not by a receipt)' }, ...(superv ? [{ value: 'exception', label: 'Exception approved' }] : [])] }, { name: 'note', label: 'Explanation', type: 'text', required: true }]} />}</li>)}</ul></>}
    </section>}

    {d.acting && <section id={standalone ? 'sec-actions' : undefined} className="box" aria-label="Tasks and case actions"><h3>Tasks and case actions</h3>
      <ul className="plain">{d.openTasks.map(t => <li key={t.id} className="stack" style={{ gap: 6 }}><span><strong>{t.title}</strong>. {t.people.length ? t.people.map((p: Row) => p.name).join(', ') : 'Unassigned'}. Due {shortDate(t.due_on)}.{t.kind === 'instruction' && ` ${t.instructions}`}</span><div className="row">
        {assigns && live && <ActionForm command="task.assign" label={t.people.length ? 'Reassign' : 'Assign'} fixed={{ caseId: id, taskId: t.id }} fields={[{ name: 'userIds', label: 'People', type: 'people', options: t.eligible, values: t.people.map((p: Row) => p.id) }, { name: 'reason', label: 'Reason', type: 'text', required: t.people.length > 0 }]} />}
        {superv && <ActionForm command="task.deadline" label="Change deadline" fixed={{ caseId: id, taskId: t.id }} fields={[{ name: 'dueOn', label: 'New due date', type: 'date', required: true, value: t.due_on ?? undefined }, reasonField]} />}
        {t.kind === 'instruction' && live && (t.people.some((p: Row) => p.id === ctx.actor.id) || (!t.people.length && role(t.roles))) && <ActionForm command="task.complete" label="Mark as done" primary fixed={{ caseId: id, taskId: t.id }} fields={[{ name: 'note', label: 'What was done', type: 'text', required: true }]} />}</div></li>)}</ul>
      <div className="row">
        {assigns && live && <ActionForm command="task.create" label="Add a task" fixed={{ caseId: id }} fields={[{ name: 'title', label: 'Task', type: 'text', required: true }, { name: 'instructions', label: 'Instructions', type: 'textarea', required: true }, { name: 'dueOn', label: 'Due date', type: 'date', required: true, value: addWorkingDays(today, 2, cal) }, { name: 'userIds', label: 'People', type: 'people', options: d.everyone }]} />}
        {live && role(SENDERS) && <ActionForm command="deficiency.open" label="Report a missing item" fixed={{ caseId: id }} fields={[{ name: 'description', label: 'What is missing', type: 'text', required: true }]} />}
        {live && role(['manager', 'admin_head', 'counsel', 'researcher', 'records', 'liaison']) && <ActionForm command="case.escalate" label="Escalate" fixed={{ caseId: id }} fields={[reasonField]} />}
        {superv && live && <ActionForm command="case.hold" label="Put on hold" fixed={{ caseId: id }} fields={[reasonField]} />}{superv && m.status === 'on_hold' && <ActionForm command="case.resume" label="Resume" primary fixed={{ caseId: id }} />}
        {superv && (m.status === 'open' || m.status === 'on_hold') && <ActionForm command="case.cancel" label="Cancel case" danger fixed={{ caseId: id }} fields={[reasonField]} confirm="Cancel this case? It stays in the history." />}
        {superv && m.status === 'closed' && <ActionForm command="case.reopen" label="Reopen" fixed={{ caseId: id }} fields={[{ name: 'step', label: 'Continue from', type: 'select', required: true, options: steps.map(s => ({ value: s.key, label: s.name })) }, reasonField]} />}
        {c.restricted && superv && <><ActionForm command="case.member" label="Add a member" fixed={{ caseId: id, action: 'add' }} fields={[{ name: 'userId', label: 'Person', type: 'select', required: true, options: d.members.filter(o => !m.members.some(x => x.id === o.value)) }]} /><ActionForm command="case.member" label="Remove a member" fixed={{ caseId: id, action: 'remove' }} fields={[{ name: 'userId', label: 'Person', type: 'select', required: true, options: m.members.map(x => ({ value: x.id, label: x.name })) }]} /></>}
      </div></section>}
    <section id={standalone ? 'sec-history' : undefined} className="box" aria-label="History"><h3>History</h3><HistoryFilter items={d.events.map(e => ({ id: e.id, group: historyGroup(e.type), text: describe(e), meta: `${stamp(e.at)}, ${e.actor_name} (${e.actor_role})` }))} /></section>
  </div>;
}
export const Timeline = ({ events, task }: { events: Row[]; task?: string }) => <ol className="line">{events.map(e => <li key={e.id} style={task && e.task_id === task ? { borderColor: 'var(--pri)' } : undefined}>{describe(e)}<small>{stamp(e.at)}, {e.actor_name} ({e.actor_role})</small></li>)}</ol>;
