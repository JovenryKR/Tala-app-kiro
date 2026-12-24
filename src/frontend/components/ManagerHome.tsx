import Link from 'next/link';
import type { Row } from '../server/db.ts';
import type { managerData } from './manager-data.ts';
import { shortDate, stamp } from '../lib/time.ts';
import { href, type Params } from '../web/session.ts';
import { timelinessLabel, tone } from '../web/words.ts';
import { ActionForm } from './ActionForm.tsx';

const VERB: Record<string, string> = { signature: 'Review and sign', decision: 'Decide', review: 'Review', approval: 'Review' };
export function ServiceFilter({ services, cards, enabled, now, keep, overview }: { services: { key: string; payload: Row }[]; cards: Record<string, { open: number; overdue: number }>; enabled: string[]; now?: string; keep: Params; overview: boolean }) {
  const late = Object.values(cards).reduce((n, c) => n + c.overdue, 0), on = (x: boolean) => (x ? 'true' as const : undefined);
  return <nav className="svc" aria-label="Services"><Link scroll={false} href={href('/', keep)} aria-current={on(overview && !now)}>All services{late > 0 && <em>{late} late</em>}</Link>{services.filter(s => enabled.includes(s.key)).map(s => { const c = cards[s.key] ?? { open: 0, overdue: 0 }; return <Link key={s.key} scroll={false} href={href('/', keep, { f: s.key })} aria-current={on(now === s.key)}>{s.payload.short} <span className="num">{c.open}</span>{c.overdue > 0 && <em>{c.overdue} late</em>}</Link>; })}</nav>;
}
export function ManagerHome({ d, keep, at, name, workspace }: { d: Awaited<ReturnType<typeof managerData>>; keep: Params; at: Date; name?: string; workspace?: string }) {
  const track = (c: Params) => href('/', keep, { s: 'tasks', ts: d.service, ...c }), days = (x: Date) => Math.floor((+at - +x) / 86_400_000), count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const Tag = ({ r }: { r: Row }) => { const l = timelinessLabel(r); return <span className={`tag ${tone(l)}`}>{r.status === 'on_hold' ? 'On hold' : l}</span>; };
  const paper: Record<string, (t: Row) => [string, string, string]> = {
    coming: t => [`Sent ${stamp(t.dispatched_at)}`, 'Not yet received', days(t.dispatched_at) > 1 ? 'late' : 'soon'], returning: t => [`Sent back ${stamp(t.back_at)}`, 'On its way back', 'soon'],
    held: t => [`Received ${stamp(t.received_at)} by ${t.receiver_name}${t.receiver_position ? `, ${t.receiver_position}` : ''}`, days(t.received_at) ? `There ${count(days(t.received_at), 'day')}` : 'Arrived today', ''], delivered: t => [`Received ${stamp(t.received_at)} by ${t.receiver_name}${t.receiver_position ? `, ${t.receiver_position}` : ''}`, 'Delivered', 'ok'] };
  return <div className="stack">
    <div className="ws-bar">
      <div>
        <div className="ws-title">{workspace ?? 'Executive Oversight'} Workspace</div>
        <p className="sm mut">Decisions, operational risks, paper outside HDMP, and team workload{name ? ` for ${name}` : ''}.</p>
      </div>
      <div className="row">
        <Link className="btn quiet" href="/reports">Reports</Link>
        <Link className="btn quiet" href={track({ who: 'all', state: 'open' })}>Task tracker</Link>
      </div>
    </div>
    <section className="panel lead" aria-label="Waiting for you"><h2>Waiting for you <span className="num">({d.mine.totals.open})</span></h2>
      {d.mine.rows.length ? <ul className="plain mgr">{d.mine.rows.map((x, i) => <li key={x.id}><span className="grow"><strong>{x.subject}</strong><small>{x.title}, {x.reference}</small></span><span className="num sm">Due {shortDate(x.due_on)}</span><Tag r={x} /><Link className={i ? 'btn' : 'btn pri'} href={href(`/case/${x.case_id}`, keep)} aria-label={`${VERB[d.kinds.get(x.id) ?? ''] ?? 'Open'}: ${x.subject}`}>{VERB[d.kinds.get(x.id) ?? ''] ?? 'Open'}</Link></li>)}</ul> : <p>Nothing is waiting for you.</p>}
      {d.mine.found > d.mine.rows.length && <p><Link href={track({ state: 'open' })}>See all {d.mine.found}</Link></p>}
      {d.load.unassigned > 0 && <p className="msg warn"><Link href={track({ who: 'none', state: 'open' })}>{count(d.load.unassigned, 'task')} with no one assigned</Link></p>}</section>
    <section className="panel" aria-label="At risk"><h2>At risk <span className="num">({d.atRisk})</span></h2>{d.risk.length ? <ul className="plain mgr">{d.risk.map(x => <li key={x.id}><span className="grow"><Link href={href(`/case/${x.id}`, keep)}><strong>{x.subject}</strong></Link><small>{x.people ? `${x.people}. ${x.why}` : x.why}</small></span><span className="num sm">Due {shortDate(x.due)}</span><Tag r={x} />
      {x.task && <ActionForm command="task.assign" label={x.task.people.length ? 'Reassign' : 'Assign'} fixed={{ caseId: x.id, taskId: x.task.id }} fields={[{ name: 'userIds', label: 'People', type: 'people', options: x.task.eligible, values: x.task.people }, { name: 'reason', label: 'Reason', type: 'text', required: x.task.people.length > 0 }]} />}</li>)}</ul> : <p>Nothing is late or due soon.</p>}{d.atRisk > d.risk.length && <p className="mut">Showing {d.risk.length} of {d.atRisk}, the most urgent first. <Link href={track({ who: 'all', ind: 'overdue' })}>See every late task</Link></p>}</section>
    <section className="panel" aria-label="Paper outside HDMP"><h2>Paper outside HDMP <span className="num">({d.paper.found})</span></h2>{d.paper.rows.length ? <ul className="plain mgr">{d.paper.rows.map(t => { const [text, tag, cls] = paper[t.state](t); return <li key={t.id}><span className="grow"><Link href={`${href(`/case/${t.case_id}`, keep)}#paper`}><strong>{t.subject}</strong></Link><small>{t.destination}. {text}</small></span><span className={`tag ${cls}`}>{tag}</span></li>; })}</ul> : <p>All paper is with HDMP.</p>}{d.paper.found > d.paper.rows.length && <p className="mut">Showing {d.paper.rows.length} of {d.paper.found}. Paper not yet received comes first.</p>}</section>
    <div className="two">
      <section className="panel" aria-label="Team workload"><h2>Team workload</h2><table><thead><tr><th>Person</th><th className="num">Open</th><th className="num">Late</th></tr></thead><tbody>{d.load.people.map(x => <tr key={x.id}><td>{x.name}<br /><small className="mut">{x.title}</small></td><td className="num"><Link href={track({ who: x.id, state: 'open' })} aria-label={`${x.open} open tasks, ${x.name}`}>{x.open}</Link></td><td className="num"><Link href={track({ who: x.id, ind: 'overdue' })} aria-label={`${x.overdue} late tasks, ${x.name}`}>{x.overdue}</Link></td></tr>)}</tbody></table></section>
      <div className="stack"><section className="panel" aria-label="Where work piles up"><h2>Where work piles up</h2>{d.steps.length ? <ul className="plain">{d.steps.map(s => <li key={s.name} className="row"><span className="grow">{s.name}</span><span className="num">{s.open} open</span>{s.overdue > 0 && <span className="tag late">{s.overdue} late</span>}</li>)}</ul> : <p>No open cases.</p>}</section>
        <section className="panel" aria-label="This month"><h2>This month</h2><ul className="plain"><li className="row"><span className="grow">New cases</span><strong className="num">{d.month.opened}</strong></li><li className="row"><span className="grow">Finished</span><strong className="num">{d.month.closed}</strong></li><li className="row"><span className="grow">Finished on time</span><strong className="num">{d.month.closed ? `${d.month.onTime} of ${d.month.closed}` : 'None yet'}</strong></li></ul><p><Link href="/reports">Open reports</Link></p></section></div>
    </div>
    <p className="row">{d.service && <Link className="btn" href={href('/', keep, { s: d.service })}>See every record in {name}</Link>}<Link className="btn" href={track({ who: 'all', state: 'open' })}>Open the task tracker</Link></p>
  </div>;
}
