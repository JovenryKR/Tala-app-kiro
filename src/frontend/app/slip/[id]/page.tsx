import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import QR from 'qrcode';
import { visible } from '../../../server/scope.ts';
import { loadCase } from '../../../server/model.ts';
import { level } from '../../../server/access.ts';
import { stamp } from '../../../lib/time.ts';
import { isId, reading } from '../../../web/session.ts';
import { Shell, shellData } from '../../../components/Shell.tsx';
import { PrintButton } from '../../../components/Small.tsx';
export const metadata = { title: 'Transmittal slip' };
export default async function Slip({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, h = await headers(), v = await reading(async ctx => {
    const p: unknown[] = [id], t = isId.test(id) ? await ctx.one(`select t.id, t.case_id from transmittals t join cases c on c.id=t.case_id where t.id=$1 and ${visible(ctx, p)}`, p) : undefined;
    if (!t) return null; const m = await loadCase(ctx, t.case_id); if (level(ctx, m) === 'status') return null;
    const t0 = m.transmittals.find(x => x.id === id)!, o = await ctx.one('select key, has_accounts from offices where id=$1', [t0.destination_id]);
    return { shell: await shellData(ctx), t: t0, scan: !ctx.cfg.signsIn(o as { key: string; has_accounts: boolean }), caseId: t.case_id as string };
  });
  if (!v) notFound();
  const { t } = v, url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}${v.scan ? `/r/${t.token}` : `/receive?ref=${t.token}`}`, svg = await QR.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
  return <Shell d={v.shell} path={`/case/${v.caseId}`} crumbs={[{ label: 'Dashboard', href: '/' }, { label: 'Case', href: `/case/${v.caseId}` }, { label: `Transmittal ${t.reference}` }]}>
    <div className="row noprint"><h1 className="grow" style={{ fontSize: 26 }}>Transmittal {t.reference}</h1><PrintButton label="Print slip" /><Link className="btn quiet" href={`/case/${v.caseId}`}>Back to the case</Link></div>
    <section className="panel stack" style={{ maxWidth: 720 }}><div className="row" style={{ alignItems: 'start' }}><div className="grow stack" style={{ gap: 8 }}><p className="sm mut">Transmittal slip</p><h2 style={{ fontSize: 30 }}>{t.reference}</h2><p><strong>To:</strong> {t.destination}</p>{!t.sealed && <><p><strong>For:</strong> {t.addressee}</p><p><strong>Carried by:</strong> {t.carrier_name}</p><p><strong>Sent:</strong> {stamp(t.dispatched_at)}</p></>}</div><div style={{ width: 170 }} role="img" aria-label="QR code that opens this package for the receiver" dangerouslySetInnerHTML={{ __html: svg }} /></div>
      {t.sealed ? <p><strong>Sealed envelope.</strong> Do not open. Receive it as one item.</p> : <table><thead><tr><th>Item</th><th className="num">Pages</th></tr></thead><tbody>{t.items.map((x: any) => <tr key={x.id}><td>{x.description}</td><td className="num">{x.declared_pages}</td></tr>)}</tbody></table>}
      {v.scan && <p><strong>To receive:</strong> scan the QR code with your phone, count the pages and enter your name. No account is needed. Keep this slip with the paper. Scan it again when you send the paper back to HDMP.</p>}
      <p className="sm">Received by (name, signature, date and time): ______________________________________</p></section>
  </Shell>;
}
