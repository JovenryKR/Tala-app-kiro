import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppError, notFound as missing } from '../../../../lib/errors.ts';
import { assertVisible } from '../../../../server/scope.ts';
import { loadCase, waitingFor } from '../../../../server/model.ts';
import { SENDERS } from '../../../../server/commands/logistics.ts';
import { hasRole, holders, officeIds } from '../../../../server/identity.ts';
import { reading } from '../../../../web/session.ts';
import { Shell, shellData } from '../../../../components/Shell.tsx';
import { SendForm } from '../../../../components/SendForm.tsx';
export const metadata = { title: 'Send paper' };
export default async function Send({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, v = await reading(async ctx => {
    await assertVisible(ctx, id); const m = await loadCase(ctx, id), svc = m.c.service_key;
    if (m.status !== 'open' || !hasRole(ctx.actor, SENDERS, svc)) throw missing();
    const mine = officeIds(ctx.actor), carriers = [...await holders(ctx, ['liaison'], svc), ...await holders(ctx, ['researcher', 'records', 'counsel', 'admin_head'], svc)].filter((h, i, a) => a.findIndex(x => x.id === h.id) === i);
    return {
      shell: await shellData(ctx), ref: m.c.reference as string, restricted: m.c.restricted as boolean, offices: (await ctx.q('select id, name from offices where active order by name')).map(o => ({ value: o.id as string, label: o.name as string })), carriers: carriers.map(c => ({ value: c.id, label: `${c.display_name}, ${ctx.cfg.get('position', c.position_key).title}` })),
      letters: m.letters.filter(l => l.cleared && !l.cancelled_at).map(l => ({ versionId: l.current.id, title: `${l.title}, version ${l.current.version}`, signed: !!l.signature, pages: (l.render?.pages ?? 1) as number, to: l.current.content.recipients, waiting: waitingFor(m, l).map(r => `${r.officeId} ${r.name}`), moving: m.transmittals.filter(t => t.state === 'in_transit' && t.items.some((x: any) => m.items.find(y => y.id === x.item_id)?.version_id === l.current.id)).map(t => ({ to: `${t.destination_id} ${t.addressee}`, ref: t.reference as string })) })),
      held: m.items.filter(i => !i.transit && mine.includes(i.holder_office_id)).map(i => ({ id: i.id as string, label: `${i.description}, ${i.pages} ${i.pages === 1 ? 'page' : 'pages'}` })), problems: m.transmittals.filter(t => t.receipt && m.deficiencies.some(d => d.transmittal_id === t.id && !d.resolved_at)).map(t => ({ value: t.id as string, label: `${t.reference} to ${t.destination}`, destinationId: t.destination_id as string, addressee: t.addressee as string }))
    };
  }).catch(e => { if (e instanceof AppError && e.status === 404) notFound(); throw e; });
  return <Shell d={v.shell} path={`/case/${id}`} crumbs={[{ label: 'Dashboard', href: '/' }, { label: v.ref, href: `/case/${id}` }, { label: 'Send paper' }]}><div className="row"><h1 className="grow" style={{ fontSize: 26 }}>Send paper for {v.ref}</h1><Link className="btn quiet" href={`/case/${id}`}>Back to the case</Link></div><SendForm caseId={id} restricted={v.restricted} offices={v.offices} carriers={v.carriers} letters={v.letters} held={v.held} problems={v.problems} /></Shell>;
}
