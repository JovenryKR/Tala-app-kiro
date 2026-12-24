import Link from 'next/link';
import { redirect } from 'next/navigation';
import { asVisitor } from '../../../server/db.ts';
import { qrView } from '../../../server/commands/logistics.ts';
import { stamp } from '../../../lib/time.ts';
import { currentActor } from '../../../web/session.ts';
import { QrReceive, QrReturn } from '../../../components/QrForms.tsx';
export const metadata = { title: 'Receive paper' };
export const dynamic = 'force-dynamic';
/** Opened by the QR code on a slip. No account is needed, and nothing about the case is shown. */
export default async function Scan({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, actor = await currentActor(), v = await asVisitor(new Date(), ctx => qrView(ctx, token));
  if (v?.login || (v && actor)) redirect(`/receive?ref=${token}`);
  return <main className="scan">
    <div className="brand"><b>TALA</b><span>Paper from HDMP Legal Services</span></div>
    {!v ? <section className="panel stack"><h1>This QR code is not in use</h1><p>The package may have been recalled. Ask HDMP for a new slip.</p></section> : <>
      <section className="panel stack"><h1>{v.reference}</h1><p>For <strong>{v.destination}</strong>. Sent {stamp(v.sentAt)}.</p>
        {v.state === 'held' && <p className="msg good">Received {stamp(v.receivedAt!)}{v.receiver && ` by ${v.receiver}`}. TALA shows this paper with your office.</p>}
        {v.state === 'returning' && <p className="msg info">Sent back {stamp(v.returnedAt!)}. HDMP will confirm when the paper arrives.</p>}
        {v.state === 'ended' && <p className="msg info">This QR code has ended. Nothing more is needed from your office.</p>}</section>
      {v.state === 'receive' && <section className="panel stack"><h2>Confirm receipt</h2><p>{v.sealed ? 'Do not open the envelope. Receive it as one item.' : 'Count the pages before you confirm.'} You can confirm only once.</p><QrReceive token={token} items={v.items} sealed={v.sealed} /></section>}
      {v.state === 'held' && <section className="panel stack"><h2>Send the paper back to HDMP</h2><p>Use this when you are finished. Skip it if the paper is yours to keep.</p><QrReturn token={token} items={v.items} /></section>}</>}
    <p className="sm mut">HDMP staff: <Link href="/login">sign in</Link></p>
  </main>;
}
