import Link from 'next/link';
import * as Q from '../../server/queries.ts';
import { stamp } from '../../lib/time.ts';
import { clean, reading } from '../../web/session.ts';
import { Shell, shellData } from '../../components/Shell.tsx';
import { FindPackage, ReceiveForm } from '../../components/ReceiveForm.tsx';
export const metadata = { title: 'Paper hand-offs' };
export default async function Receive({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const p = clean(await searchParams), v = await reading(async ctx => ({ shell: await shellData(ctx), arriving: await Q.arriving(ctx), carrying: await Q.carrying(ctx), pack: p.ref ? await Q.packageFor(ctx, p.ref) : undefined, ours: p.ref ? await Q.sentByUs(ctx, p.ref) : undefined, coming: await Q.comingBack(ctx) }));
  const wait = v.arriving.filter(t => !t.received), done = v.arriving.filter(t => t.received);
  return <Shell d={v.shell} path="/receive"><h1 style={{ fontSize: 26 }}>Paper hand-offs</h1>
    <section className="panel"><h2>Receive a package</h2><FindPackage /></section>
    {v.pack === null && v.ours && <section className="panel stack"><h2>{v.ours.reference}</h2><p>HDMP sent this package to {v.ours.destination}. Record its receipt or its return on the case.</p><div><Link className="btn pri" href={`/case/${v.ours.case_id}#paper`}>Open the case</Link></div></section>}
    {v.pack === null && !v.ours && <p className="msg" role="alert">No package with that reference is addressed to your office. Nothing was changed.</p>}
    {v.pack && <section className="panel stack" aria-label={`Package ${v.pack.reference}`}><h2>{v.pack.reference}</h2><p>To {v.pack.destination}{v.pack.addressee && `, for ${v.pack.addressee}`}. {v.pack.dispatched_at && ` Carried by ${v.pack.carrier}. Sent ${stamp(v.pack.dispatched_at)}.`}</p>{v.pack.received ? <p className="msg good">Already received{v.pack.received_at && ` on ${stamp(v.pack.received_at)}`}. Nothing more to do.</p> : v.pack.blocked ? <p className="msg warn">You sent or carried this package, so another person in your office must confirm it.</p> : <ReceiveForm user={v.shell.id} key={v.pack.id} reference={v.pack.reference} items={v.pack.items} sealed={v.pack.sealed} />}</section>}
    {v.coming.length > 0 && <section className="panel"><h2>On its way back to HDMP</h2><ul className="plain">{v.coming.map(t => <li key={t.id} className="row"><span className="grow"><strong>{t.reference}</strong> from {t.destination}<br /><small className="mut">Carried by {t.carried_by}, sent {stamp(t.sent_at)}</small></span><Link className="btn" href={`/case/${t.case_id}#paper`}>Check and confirm</Link></li>)}</ul></section>}
    <section className="panel"><h2>On the way to your office</h2>{wait.length ? <ul className="plain">{wait.map(t => <li key={t.id} className="row"><span className="grow"><strong>{t.reference}</strong> {t.sealed && <span className="tag">Sealed</span>}<br /><small className="mut">{t.dispatched_at ? `Carried by ${t.carrier}, sent ${stamp(t.dispatched_at)}` : 'You are carrying this package'}</small></span><Link className="btn" href={`/receive?ref=${t.reference}`}>Check and receive</Link></li>)}</ul> : <p className="mut">Nothing is on the way.</p>}</section>
    {v.carrying.length > 0 && <section className="panel"><h2>You are carrying</h2><ul className="plain">{v.carrying.map(t => <li key={t.id}><strong>{t.reference}</strong> {t.sealed && <span className="tag">Sealed</span>} to {t.destination}</li>)}</ul></section>}
    {done.length > 0 && <section className="panel"><h2>Received in the last 14 days</h2><ul className="plain">{done.map(t => <li key={t.id}><strong>{t.reference}</strong> <span className={`tag ${t.complete ? 'ok' : 'soon'}`}>{t.complete ? 'Complete' : 'With problems'}</span> <small className="mut">{t.received_at && stamp(t.received_at)}</small></li>)}</ul></section>}
  </Shell>;
}
