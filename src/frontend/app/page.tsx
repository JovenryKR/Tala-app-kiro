import Link from 'next/link';
import Form from 'next/form';
import * as Q from '../server/queries.ts';
import type { Ctx, Row } from '../server/db.ts';
import { hasRole, homePage } from '../server/identity.ts';
import { ManagerHome, ServiceFilter } from '../components/ManagerHome.tsx';
import { managerData } from '../components/manager-data.ts';
import { isDate, manilaDate, shortDate } from '../lib/time.ts';
import { clean, href, isId, reading, type Params } from '../web/session.ts';
import { STATUS, timelinessLabel, tone } from '../web/words.ts';
import { Shell, shellData, type ShellData } from '../components/Shell.tsx';
import { CaseRecord, Timeline, loadRecord } from '../components/CaseRecord.tsx';
import { Icon } from '../components/icons.tsx';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Dashboard | TALA' } };
const uuid = isId;
const Chev = () => <span className="chev"><Icon name="down" size={20} /></span>;
const Tag = ({ r }: { r: Row }) => { const l = timelinessLabel(r); return <span className={`tag ${tone(l)}`}>{r.status === 'on_hold' ? 'On hold' : l}</span>; };
const Pages = ({ p, page, pages }: { p: Params; page: number; pages: number }) => pages < 2 ? null : <nav className="row" aria-label="Pages">{page > 1 && <Link className="btn" scroll={false} href={href('/', p, { page: String(page - 1), open: undefined })}>Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="btn" scroll={false} href={href('/', p, { page: String(page + 1), open: undefined })}>Next</Link>}</nav>;
const Search = ({ p, placeholder }: { p: Params; placeholder: string }) => <Form action="/" scroll={false} className="row grow">{Object.entries(p).filter(([k]) => !['q', 'page', 'open'].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<label className="sr" htmlFor="q">Search</label><input id="q" name="q" type="search" key={p.q ?? ''} defaultValue={p.q} placeholder={placeholder} style={{ flex: '1 1 180px', width: 'auto' }} /><button className="btn">Search</button></Form>;

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = clean(await searchParams), v = await reading(async ctx => {
    const { at, date, past } = Q.moment(ctx.now, isDate(p.asof) ? p.asof : undefined), services = ctx.cfg.services(), sel = p.s === 'tasks' ? 'tasks' : services.find(s => s.key === p.s && s.payload.enabled)?.key;
    const lead = homePage(ctx.actor) === 'manager_page' && Q.isSupervisor(ctx), only = lead && p.f && ctx.cfg.enabled().includes(p.f) ? p.f : undefined; // the page follows the position's settings
    const shell = await shellData(ctx);
    return {
      shell, lead, only, date, services, enabled: ctx.cfg.enabled(), cards: await Q.cards(ctx, at), mine: (await Q.tasks(ctx, at, { who: 'me', state: 'open', limit: 1 })).totals, sel,
      body: sel === 'tasks' ? await tracker(ctx, at, p) : sel ? await service(ctx, at, p, sel) : lead ? <ManagerHome d={await managerData(ctx, at, past, only)} at={at} keep={{ asof: p.asof }} name={only && ctx.cfg.get('service', only).short} workspace={shell.workspace} /> : first(await Q.firstView(ctx, at, past), { asof: p.asof }, shell)
    };
  });
  const keep = { asof: p.asof };
  return <Shell d={v.shell} path="/" params={p} asOf={v.date}>
    <h1 className="sr">Legal Services Monitoring Dashboard</h1>
    {v.lead ? <ServiceFilter services={v.services} cards={v.cards} enabled={v.enabled} keep={keep} now={v.sel ? v.sel : v.only} overview={!v.sel} /> : <nav className="cards" aria-label="Categories">
      {v.services.map(({ key, payload: s }) => { const n = v.cards[key] ?? { open: 0, overdue: 0 }, on = v.enabled.includes(key), here = v.sel === key; return <Link key={key} scroll={false} href={href('/', keep, { s: here || !on ? undefined : key })} aria-current={here ? 'true' : undefined}><b>{s.order}</b><Icon name={s.icon} size={28} /><span /><span className="n">{s.name}{s.restricted && <span className="sr"> (restricted)</span>}</span><span className="c">{on ? <>{n.open} open{n.overdue > 0 ? <>, <em>{n.overdue} overdue</em></> : ', 0 overdue'}</> : 'Not switched on'}</span></Link>; })}
      <Link scroll={false} className="mint" href={href('/', keep, { s: v.sel === 'tasks' ? undefined : 'tasks' })} aria-current={v.sel === 'tasks' ? 'true' : undefined}><b>8</b><Icon name="tasks" size={28} /><span /><span className="n">Task Tracker</span><span className="c">{v.mine.open} open for you{v.mine.overdue > 0 && <>, <em>{v.mine.overdue} overdue</em></>}</span></Link>
    </nav>}
    {v.body}
  </Shell>;
}

const many = (n: number, one: string) => `${n} ${n === 1 ? one : one.endsWith('y') ? one.slice(0, -1) + 'ies' : one + 's'}`;
function first(f: Awaited<ReturnType<typeof Q.firstView>>, keep: Params, shell: ShellData) {
  const caseRow = (x: Row) => <li key={x.id} className="row"><span className="grow"><Link href={href(`/case/${x.id}`, keep)}><strong>{x.reference}</strong></Link> {x.subject}<br /><small className="mut">{x.active ? `${x.step_name ?? 'Closing'}, ${x.people ?? 'unassigned'}` : STATUS[x.status]}</small></span>{x.active && x.due && <span className="num">Due {shortDate(x.due)}</span>}<Tag r={x} /></li>;
  const waiting = f.notes.filter(n => n.n > 0);
  const quick = shell.links.filter(([h]) => h !== '/' && h !== '/inbox').slice(0, 3);
  return <div className="stack">
    <div className="ws-bar">
      <div>
        <div className="ws-title">{shell.workspace} Workspace</div>
        <p className="sm mut">{shell.titles[0] ?? 'Select a service card above to view records.'}{shell.titles.length > 1 ? ` (+${shell.titles.length - 1} more)` : ''}</p>
      </div>
      {quick.length > 0 && <div className="row">{quick.map(([h, t]) => <Link key={h} className="btn quiet" href={h}>{t}</Link>)}</div>}
    </div>
    <p className="mut">Select a card to see its records. Select it again to close it.</p>
    {(waiting.length > 0 || (f.notes.length > 0 && !f.mine)) && <section className="panel"><h2>For your attention</h2>{waiting.length ? <ul className="plain">{waiting.map(n => <li key={n.text}><Link href={n.to}><strong>{many(n.n, n.thing)}</strong> {n.text}</Link></li>)}</ul> : <p>Nothing needs your attention now.</p>}</section>}
    {f.mine && <section className="panel"><h2>Next for you</h2>{f.mine.rows.length ? <><ul className="plain">{f.mine.rows.map(x => <li key={x.id} className="row"><span className="grow"><Link href={href(`/case/${x.case_id}`, keep)}><strong>{x.title}</strong></Link><br /><small className="mut">{x.reference}, {x.subject}</small></span>{x.due_on && <span className="num">Due {shortDate(x.due_on)}</span>}<Tag r={x} /></li>)}</ul><p><Link href={href('/', keep, { s: 'tasks', state: 'open' })}>{f.mine.totals.open === 1 ? 'See your open task' : `See all ${f.mine.totals.open} of your open tasks`}</Link></p></> : <p>No open tasks are assigned to you.</p>}</section>}
    {f.late && <section className="panel"><h2>Overdue by {Q.LATE_DAYS} or more working days</h2>{f.late.rows.length ? <><ul className="plain">{f.late.rows.map(caseRow)}</ul><p className="mut">{f.late.found > f.late.rows.length ? `Showing the ${f.late.rows.length} oldest of ${f.late.found} cases.` : `${many(f.late.found, 'case')}.`}</p></> : <p>None.</p>}</section>}
    {f.load && <section className="panel"><h2>Workload</h2><p><Link href={href('/', keep, { s: 'tasks', who: 'all', state: 'open' })}>{many(f.load.overall, 'open task')}</Link> in all, <Link href={href('/', keep, { s: 'tasks', who: 'none', state: 'open' })}>{f.load.unassigned} unassigned</Link>.</p></section>}
    {f.own && <section className="panel"><h2>Your requests</h2>{f.own.rows.length ? <><ul className="plain">{f.own.rows.map(caseRow)}</ul>{f.own.found > f.own.rows.length && <p className="mut">Showing {f.own.rows.length} of {f.own.found}. Select a card above for the rest.</p>}</> : <p>You have no requests yet.</p>}</section>}
  </div>;
}

async function service(ctx: Ctx, at: Date, p: Params, key: string) {
  const s = ctx.cfg.get('service', key), ind = Q.isIndicator(p.ind) ? p.ind : undefined, r = await Q.register(ctx, at, { service: key, type: p.type, ind, step: p.step, q: p.q, page: Number(p.page) || 1 });
  const types = ctx.cfg.letterTypes(key).filter(t => t.payload.active || t.key in r.types), routes = [...new Set(types.filter(t => !p.type || t.key === p.type).map(t => t.payload.route))].flatMap(k => ctx.cfg.find('route', k)?.payload.steps ?? []);
  const lane = [...new Map(routes.map(x => [x.key, x.name])), ['_close', 'Check evidence and close'] as [string, string]]; for (const k of Object.keys(r.steps)) if (!lane.some(l => l[0] === k)) lane.push([k, `${r.steps[k].name} (earlier route)`]);
  const open = (p.open ?? '').split(',').filter(x => uuid.test(x)).slice(-8), shown = new Map(); for (const x of r.rows) if (open.includes(x.id)) shown.set(x.id, await loadRecord(ctx, x.id, at));
  const go = (c: Params) => href('/', p, { page: undefined, open: undefined, ...c }), name = (k: string) => ctx.cfg.find('letter_type', k)?.payload.name ?? k, filtered = ind || p.step || p.q || p.type;
  const kpi = ([k, t]: readonly [Q.Indicator, string]) => <Link key={k} scroll={false} href={go({ ind: ind === k ? undefined : k })} aria-current={ind === k ? 'true' : undefined} className={k === 'overdue' && r.totals.overdue ? 'late' : k === 'due_soon' && r.totals.due_soon ? 'soon' : ''}><b className="num">{r.totals[k]}</b><span>{t}{k === 'done_month' && <small>{r.totals.done_month ? `${Math.round(100 * r.totals.on_time / r.totals.done_month)}% on time` : 'None yet'}</small>}</span></Link>;
  return <section className="stack" aria-label={s.name}>
    <div className="bar"><div><h2>{s.order}. {s.name} {s.restricted && <span className="tag lock">Restricted</span>}</h2><p>{s.scope}</p></div><span>{r.totals.active} open {r.totals.active === 1 ? 'case' : 'cases'}</span></div>
    <nav className="chips" aria-label="Letter types"><Link scroll={false} href={go({ type: undefined, step: undefined })} aria-current={!p.type ? 'true' : undefined}>All types</Link>{types.map(t => <Link key={t.key} scroll={false} href={go({ type: p.type === t.key ? undefined : t.key, step: undefined })} aria-current={p.type === t.key ? 'true' : undefined}>{t.payload.name}{!t.payload.active && ' (retired)'} <span className="num">{r.types[t.key] ?? 0}</span></Link>)}</nav>
    <nav className="kpis" aria-label="Indicators">{Q.INDICATORS.slice(0, 6).map(kpi)}</nav><nav className="kpis minor" aria-label="More indicators">{Q.INDICATORS.slice(6).map(kpi)}</nav>
    <div className="panel"><h3>Open cases by step</h3><nav className="lane" aria-label="Process steps" tabIndex={0}>{lane.map(([k, t]) => { const x = r.steps[k]; return <Link key={k} scroll={false} className={x?.overdue ? 'hot' : ''} href={go({ step: p.step === k ? undefined : k })} aria-current={p.step === k ? 'true' : undefined}><b className="num">{x?.open ?? 0}</b>{t}{x?.overdue > 0 && <em>{x.overdue} overdue</em>}</Link>; })}</nav></div>
    <div className="row"><h3>{r.found} {r.found === 1 ? 'record' : 'records'}</h3><Search p={p} placeholder="Reference, subject, person or office" />{filtered && <Link className="btn quiet" scroll={false} href={href('/', { s: p.s, asof: p.asof })}>Clear filters</Link>}<a className="btn quiet" href={href('/api/export/cases', p, { open: undefined, page: undefined })}>Export CSV</a></div>
    <ul className="list">
      <li className="item r cols" aria-hidden="true"><span>Reference</span><span>Subject</span><span>Current step</span><span>Paper</span><span>Due</span><span>Status</span><span /></li>
      {r.rows.map(x => {
        const on = open.includes(x.id), next = on ? open.filter(o => o !== x.id) : [...open, x.id]; return <li key={x.id} id={x.reference}>
          <Link className="item r" scroll={false} href={href('/', p, { open: next.join(',') || undefined })} aria-expanded={on}>
            <span><strong>{x.reference}</strong><small>{name(x.letter_type_key)}</small></span><span className="wide">{x.subject}<small>From {x.origin_name}</small></span><span>{x.active ? x.step_name : STATUS[x.status]}<small>{x.active ? x.people ?? 'Unassigned' : ''}</small></span><span>{x.moving ? <>In transit to {x.transit_to}<small>{x.transit_ref}</small></> : x.holder ?? 'No paper recorded'}</span><span className="num due"><span className="k">{x.active ? 'Due ' : 'Ended '}</span>{x.active ? shortDate(x.due) : shortDate(manilaDate(x.status_at))}</span><span><Tag r={x} /></span><Chev /></Link>
          {on && <div className="open"><CaseRecord d={shown.get(x.id)} /></div>}</li>;
      })}
      {!r.rows.length && <li className="empty">{filtered ? 'No records match these filters.' : 'No records yet.'}</li>}
    </ul><Pages p={p} page={r.page} pages={r.pages} />
  </section>;
}

async function tracker(ctx: Ctx, at: Date, p: Params) {
  const boss = Q.isSupervisor(ctx), who = boss && p.who && (['all', 'none'].includes(p.who) || uuid.test(p.who)) ? p.who : 'me', svc = p.ts && ctx.cfg.enabled().includes(p.ts) ? p.ts : undefined;
  const state = p.state === 'open' || p.state === 'done' ? p.state : 'all', ind = (['overdue', 'due_soon', 'returned', 'unassigned'] as const).find(i => i === p.ind), r = await Q.tasks(ctx, at, { who, service: svc, type: p.type, state, ind, q: p.q, page: Number(p.page) || 1 });
  const w = boss ? await Q.workload(ctx, at, { service: svc, type: p.type }) : null, sel = r.rows.find(x => x.id === p.open), rec = sel && await loadRecord(ctx, sel.case_id, at), t = r.totals;
  const base = { s: 'tasks', asof: p.asof, who: p.who }, go = (c: Params) => href('/', p, { page: undefined, open: undefined, ...c }), filtered = svc || p.type || p.state || ind || p.q, types = ctx.cfg.letterTypes(svc).filter(x => ctx.cfg.enabled().includes(x.payload.service));
  const num = (k: string, n: number, label: string, c: Params, on: boolean, cls = '') => <Link key={k} scroll={false} href={go(on ? { state: undefined, ind: undefined } : { state: undefined, ind: undefined, ...c })} aria-current={on ? 'true' : undefined} className={n ? cls : ''}><b className="num">{n}</b><span>{label}</span></Link>;
  const person = w?.people.find(x => x.id === who)?.name, title = who === 'me' ? 'Assigned to me' : who === 'all' ? 'Everyone' : who === 'none' ? 'Unassigned' : person ?? 'One person';
  return <section className="stack" aria-label="Task Tracker">
    <div className="bar"><div><h2>8. Task Tracker</h2><p>Every task you may see across all services, including completed ones.</p></div><span>{title}</span></div>
    {boss && <div className="chips"><Link scroll={false} href={go({ who: undefined })} aria-current={who === 'me' ? 'true' : undefined}>Assigned to me</Link><Link scroll={false} href={go({ who: 'all' })} aria-current={who === 'all' ? 'true' : undefined}>Everyone</Link>{person && <Link scroll={false} href={go({ who })} aria-current="true">{person}</Link>}</div>}
    <nav className="kpis" aria-label="Task counts">{num('o', t.open, 'Open tasks', { state: 'open' }, state === 'open' && !ind)}{num('v', t.overdue, 'Overdue', { ind: 'overdue' }, ind === 'overdue', 'late')}{num('d', t.due_soon, 'Due soon', { ind: 'due_soon' }, ind === 'due_soon', 'soon')}{num('r', t.returned, 'Returned for correction', { ind: 'returned' }, ind === 'returned')}{num('u', t.unassigned, 'Unassigned', { ind: 'unassigned' }, ind === 'unassigned')}{num('c', t.done, 'Completed', { state: 'done' }, state === 'done')}</nav>
    {w && <details className="panel" open={who !== 'me' || undefined}><summary><strong>Workload</strong>: {w.overall} open {w.overall === 1 ? 'task' : 'tasks'} overall, {w.assigned} assigned, {w.unassigned} unassigned</summary><div className="tablewrap"><table><thead><tr><th>Person</th><th className="num">Open</th><th className="num">Overdue</th><th className="num">Received this month</th><th className="num">Completed this month</th></tr></thead><tbody>
      {w.people.map(x => <tr key={x.id}><td>{x.name}<br /><small className="mut">{x.title}</small></td><td className="num"><Link scroll={false} aria-label={`${x.open} open tasks, ${x.name}`} href={go({ who: x.id, state: 'open', ind: undefined, q: undefined })}>{x.open}</Link></td><td className="num"><Link scroll={false} aria-label={`${x.overdue} overdue tasks, ${x.name}`} href={go({ who: x.id, state: undefined, ind: 'overdue', q: undefined })}>{x.overdue}</Link></td><td className="num">{x.received}</td><td className="num">{x.done}</td></tr>)}
      <tr><td>Unassigned</td><td className="num"><Link scroll={false} aria-label={`${w.unassigned} unassigned tasks`} href={go({ who: 'none', state: 'open', ind: undefined, q: undefined })}>{w.unassigned}</Link></td><td /><td /><td /></tr><tr><td><strong>Overall</strong><br /><small className="mut">A shared task counts once</small></td><td className="num"><Link scroll={false} aria-label={`${w.overall} open tasks overall`} href={go({ who: 'all', state: 'open', ind: undefined, q: undefined })}>{w.overall}</Link></td><td /><td /><td /></tr></tbody></table></div></details>}
    <Form action="/" scroll={false} className="panel pair" key={JSON.stringify(p)}><input type="hidden" name="s" value="tasks" />{p.asof && <input type="hidden" name="asof" value={p.asof} />}{p.who && <input type="hidden" name="who" value={p.who} />}{ind && <input type="hidden" name="ind" value={ind} />}
      <div><label htmlFor="ts">Service</label><select id="ts" name="ts" defaultValue={svc ?? ''}><option value="">All services</option>{ctx.cfg.services().filter(x => x.payload.enabled).map(x => <option key={x.key} value={x.key}>{x.payload.name}</option>)}</select></div>
      <div><label htmlFor="type">Letter type</label><select id="type" name="type" defaultValue={p.type ?? ''}><option value="">All types</option>{types.map(x => <option key={x.key} value={x.key}>{x.payload.name}</option>)}</select></div>
      <div><label htmlFor="state">Status</label><select id="state" name="state" defaultValue={p.state ?? ''}><option value="">Open and completed</option><option value="open">Open</option><option value="done">Completed</option></select></div>
      <div><label htmlFor="q">Search</label><input id="q" type="search" name="q" defaultValue={p.q} /></div>
      <div className="row" style={{ alignSelf: 'end' }}><button className="btn pri">Apply</button><Link className="btn quiet" scroll={false} href={href('/', base)}>Reset filters</Link></div></Form>
    <div className="row"><h3 className="grow">{r.found} {r.found === 1 ? 'task' : 'tasks'}{filtered ? ' match' : ''}</h3>
      <div className="chips" role="group" aria-label="Task view"><Link scroll={false} href={go({ view: undefined })} aria-current={p.view !== 'board' && p.view !== 'schedule' ? 'true' : undefined}>List</Link><Link scroll={false} href={go({ view: 'board' })} aria-current={p.view === 'board' ? 'true' : undefined}>Board</Link><Link scroll={false} href={go({ view: 'schedule' })} aria-current={p.view === 'schedule' ? 'true' : undefined}>Schedule</Link></div>
      <a className="btn quiet" href={href('/api/export/tasks', { ...p, who, open: undefined, page: undefined })}>Export CSV</a></div>
    {p.view === 'board' ? <div className="board" aria-label="Task board">
      {([
        ['Overdue', r.rows.filter(x => x.status === 'open' && x.overdue)],
        ['Due soon', r.rows.filter(x => x.status === 'open' && !x.overdue && x.due_soon)],
        ['On track', r.rows.filter(x => x.status === 'open' && !x.overdue && !x.due_soon)],
        ['Completed', r.rows.filter(x => x.status !== 'open')],
      ] as [string, Row[]][]).map(([col, rows]) => (
        <section key={col} className="board-col" aria-label={col}>
          <h4><span>{col}</span><span className="badge">{rows.length}</span></h4>
          {rows.map(x => (
            <Link key={x.id} className="board-card" href={href(`/case/${x.case_id}`, { asof: p.asof })}>
              <strong>{x.title}</strong>
              <span className="sm">{x.reference} · {x.subject}</span>
              <span className="sm mut">{x.names ?? 'Unassigned'} · Due {shortDate(x.due_on)}</span>
            </Link>
          ))}
          {!rows.length && <p className="sm mut">None</p>}
        </section>
      ))}
    </div> : p.view === 'schedule' ? (() => {
      const today = manilaDate(at);
      const groups: [string, Row[]][] = [
        ['Overdue', r.rows.filter(x => x.status === 'open' && x.overdue)],
        ['Due today', r.rows.filter(x => x.status === 'open' && !x.overdue && x.due_on === today)],
        ['Upcoming', r.rows.filter(x => x.status === 'open' && !x.overdue && x.due_on && x.due_on > today)],
        ['No due date', r.rows.filter(x => x.status === 'open' && !x.due_on)],
        ['Completed', r.rows.filter(x => x.status !== 'open')],
      ];
      const shown = groups.filter(([, rows]) => rows.length > 0);
      return <div className="schedule" aria-label="Task schedule">
        {shown.length ? shown.map(([label, rows]) => (
          <section key={label} className="panel stack" style={{ gap: 10 }} aria-label={label}>
            <h3>{label} <span className="badge">{rows.length}</span></h3>
            <ul className="plain">
              {rows.map(x => (
                <li key={x.id} className="row">
                  <span className="grow">
                    <Link href={href(`/case/${x.case_id}`, { asof: p.asof })}><strong>{x.title}</strong></Link>
                    <br /><small className="mut">{x.reference}, {x.subject} · {x.names ?? 'Unassigned'}</small>
                  </span>
                  {x.due_on && <span className="num sm">{shortDate(x.due_on)}</span>}
                  <Tag r={x} />
                </li>
              ))}
            </ul>
          </section>
        )) : <p className="panel empty">{filtered ? 'No tasks match these filters.' : 'No tasks here.'}</p>}
      </div>;
    })() : (
      <ul className="list"><li className="item t cols" aria-hidden="true"><span>Task</span><span>Case</span><span>Assigned to</span><span>Due</span><span>Status</span><span /></li>
        {r.rows.map(x => {
          const on = x.id === p.open; return <li key={x.id}><Link className="item t" scroll={false} aria-expanded={on} href={href('/', p, { open: on ? undefined : x.id })}><span className="wide">{x.title}{x.returned && <small>Correction</small>}</span><span><strong>{x.reference}</strong><small>{x.subject}</small></span><span>{x.names ?? 'Unassigned'}</span><span className="num due"><span className="k">Due </span>{shortDate(x.due_on)}</span><span><Tag r={x} /></span><Chev /></Link>
            {on && rec && <div className="open"><p>{rec.m.c.service_key ? ctx.cfg.get('service', rec.m.c.service_key).name : ''}. {x.instructions}</p><p><Link className="btn pri" href={href(`/case/${x.case_id}`, { asof: p.asof })}>Open the case{x.status === 'open' && !p.asof ? ' to act on this task' : ''}</Link></p><h4>Timeline</h4><Timeline events={rec.events} task={x.id} /></div>}</li>;
        })}
        {!r.rows.length && <li className="empty">{filtered ? 'No tasks match these filters.' : 'No tasks here.'}</li>}</ul>)}<Pages p={p} page={r.page} pages={r.pages} />
  </section>;
}
