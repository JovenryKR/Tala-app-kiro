import Link from 'next/link';
import { notFound } from 'next/navigation';
import * as Q from '../../server/queries.ts';
import { isDate, shortDate } from '../../lib/time.ts';
import { clean, reading } from '../../web/session.ts';
import { Shell, shellData } from '../../components/Shell.tsx';
import { PrintButton } from '../../components/Small.tsx';
export const metadata = { title: 'Reports' };
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : 'No data'), days = (n: number | null) => (n === null ? 'No data' : `${n.toFixed(1)} days`);
export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const p = clean(await searchParams), v = await reading(async ctx => {
    if (!Q.isStaffActor(ctx)) return null;
    const { at, date } = Q.moment(ctx.now, isDate(p.asof) ? p.asof : undefined), to = isDate(p.to) && p.to <= date ? p.to : date, from = isDate(p.from) && p.from <= to ? p.from : `${to.slice(0, 7)}-01`, svc = ctx.cfg.enabled().includes(p.s ?? '') ? p.s : undefined;
    return { shell: await shellData(ctx), date, from, to, svc, r: await Q.report(ctx, at, { service: svc, from, to }), names: Object.fromEntries(ctx.cfg.letterTypes().map(t => [t.key, t.payload.name])), services: ctx.cfg.services().filter(s => s.payload.enabled).map(s => ({ key: s.key, name: s.payload.name })) };
  });
  if (!v) notFound();
  const { r } = v, max = Math.max(1, ...r.aging.map(a => a.n));
  return <Shell d={v.shell} path="/reports" params={p} asOf={v.date}><div className="row"><h1 className="grow" style={{ fontSize: 26 }}>Management report</h1><span className="noprint"><PrintButton label="Print report" /></span></div><p>{v.svc ? v.services.find(s => s.key === v.svc)!.name : 'All services you may see'}, {shortDate(v.from)} to {shortDate(v.to)}. Open work is shown as of {shortDate(v.date)}.</p>
    <form className="panel pair noprint" action="/reports">{p.asof && <input type="hidden" name="asof" value={p.asof} />}<div><label htmlFor="from">From</label><input id="from" type="date" name="from" defaultValue={v.from} max={v.date} /></div><div><label htmlFor="to">To</label><input id="to" type="date" name="to" defaultValue={v.to} max={v.date} /></div><div><label htmlFor="s">Service</label><select id="s" name="s" defaultValue={v.svc ?? ''}><option value="">All services</option>{v.services.map(s => <option key={s.key} value={s.key}>{s.name}</option>)}</select></div><div style={{ alignSelf: 'end' }}><button className="btn pri">Show</button></div></form>
    <div className="two"><section className="box"><h2 style={{ fontSize: 19 }}>Results</h2><div className="tablewrap"><table><tbody>
      {([['Cases opened in the period', r.opened, ''], ['Cases closed in the period', r.closed, ''], ['Closed on time', pct(r.onTime, r.closed), `${r.onTime} of ${r.closed} closed`], ['Overdue share of open work', pct(r.overdue, r.withDue), `${r.overdue} of ${r.withDue} open cases with a deadline. ${r.noDue} have none`], ['Return rate', pct(r.returned, r.reviewed), `${r.returned} of ${r.reviewed} reviewed cases were sent back at least once`], ['Middle time from arrival to closure', days(r.median), `Median of ${r.measured} cases, calendar days`], ['Average time from arrival to closure', days(r.mean), `${r.missingArrival} closed cases have no arrival time`]] as [string, string | number, string][]).map(([a, b, c]) => <tr key={a}><td>{a}<br /><small className="mut">{c}</small></td><td className="num"><strong>{b}</strong></td></tr>)}</tbody></table></div></section>
    <section className="box"><h2 style={{ fontSize: 19 }}>Age of open cases</h2><p className="sm mut">Working days since registration. {r.live} open cases.</p><table><tbody>{r.aging.map(a => <tr key={a.label}><td style={{ width: 96 }}>{a.label}</td><td><div className="bar-track" aria-hidden="true"><div className="bar-fill" style={{ width: `${(100 * a.n) / max}%`, minWidth: a.n ? 6 : 0 }} /></div></td><td className="num"><strong>{a.n}</strong></td></tr>)}</tbody></table></section></div>
    <section className="panel"><h2>By letter type</h2><div className="tablewrap"><table><thead><tr><th>Letter type</th><th className="num">Opened</th><th className="num">Closed</th><th className="num">Open now</th></tr></thead><tbody>{r.byType.map(t => <tr key={t.key}><td>{v.names[t.key] ?? t.key}</td><td className="num">{t.opened}</td><td className="num">{t.closed}</td><td className="num">{t.live}</td></tr>)}</tbody></table></div><p className="sm noprint"><Link href="/letters">See letter totals</Link>. This report counts cases, not letters or tasks.</p></section>
  </Shell>;
}
