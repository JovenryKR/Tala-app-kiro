import type { CaseModel } from '../server/model.ts';
import type { Row } from '../server/db.ts';
import { stamp } from '../lib/time.ts';
/** Every hand-off of a case in order: who sent it, who received it, and when. */
export function PaperTrail({ m }: { m: CaseModel }) {
  const names = (t: Row, ids?: string[]) => (t.sealed && m.c.restricted ? 'Sealed envelope' : t.items.filter((x: Row) => !ids || ids.includes(x.item_id)).map((x: Row) => x.description).join(', '));
  const rows = m.transmittals.filter(t => t.state !== 'recalled').flatMap(t => [
    { at: t.dispatched_at as Date, key: t.id as string, ref: t.reference as string, way: `HDMP to ${t.destination}`, what: names(t), sent: t.dispatched_at as Date | null, by: `${t.dispatched_by_name}, carried by ${t.carrier_name}`, got: t.receipt?.received_at as Date | undefined, who: t.receipt && `${t.receipt.receiver_name}${t.receipt.receiver_position ? `, ${t.receipt.receiver_position}` : ''}`, how: t.receipt && ({ qr: 'QR code', signed_copy: 'Signed copy', receiver: 'TALA account' } as Row)[t.receipt.method] },
    ...t.returns.map((b: Row) => ({ at: (b.sent_at ?? b.received_at) as Date, key: b.id as string, ref: t.reference as string, way: `${t.destination} to HDMP`, what: names(t, b.got ? b.got.filter((g: Row) => g.accepted).map((g: Row) => g.item) : b.item_ids) || 'Nothing arrived', sent: b.sent_at as Date | null, by: b.sent_at ? `${b.sent_name}, ${b.sent_position}, carried by ${b.carried_by}` : 'Not announced by the office', got: b.received_at as Date | undefined, who: b.received_name, how: b.received_at && 'TALA account' })),
  ]).sort((a, b) => +a.at - +b.at);
  if (!rows.length) return null;
  return <div className="tablewrap" tabIndex={0} role="region" aria-label="Paper trail"><table className="trail"><caption>Paper trail</caption><thead><tr><th>From and to</th><th>Paper</th><th>Sent</th><th>Received</th></tr></thead><tbody>
    {rows.map(r => <tr key={r.key}><td data-k="From and to"><strong>{r.way}</strong><small>{r.ref}</small></td><td data-k="Paper">{r.what}</td><td data-k="Sent">{r.sent ? stamp(r.sent) : 'Time not known'}<small>{r.by}</small></td><td data-k="Received">{r.got ? <>{stamp(r.got)}<small>{r.who}. {r.how}</small></> : <span className="tag soon">Not yet received</span>}</td></tr>)}</tbody></table></div>;
}
