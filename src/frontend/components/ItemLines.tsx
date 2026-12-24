'use client';
import { useState } from 'react';
interface Item { id: string; description: string; pages: number | null }
export const readLines = (d: FormData, items: Item[], sealed: boolean) => items.map(i => { const ok = d.get(`${i.id}-ok`) !== 'no'; return { id: i.id, accepted: ok, pages: sealed || !ok ? null : Number(d.get(`${i.id}-pages`)), condition: d.get(`${i.id}-cond`), remarks: String(d.get(`${i.id}-note`) ?? '') }; });
/** One box per paper: did it arrive, how many pages, and in what condition. */
export function ItemLines({ items, sealed, yes, no, why = true }: { items: Item[]; sealed: boolean; yes: string; no: string; why?: boolean }) {
  const [refused, setRefused] = useState<Record<string, boolean>>({});
  return <>{items.map(i => { const off = !!refused[i.id]; return <fieldset key={i.id}><legend>{i.description}</legend>
    <div className="row"><label className="tick"><input type="radio" name={`${i.id}-ok`} value="yes" defaultChecked onChange={() => setRefused(r => ({ ...r, [i.id]: false }))} />{yes}</label><label className="tick"><input type="radio" name={`${i.id}-ok`} value="no" onChange={() => setRefused(r => ({ ...r, [i.id]: true }))} />{no}</label></div>
    <div className="pair">{!sealed && !off && <div><label htmlFor={`${i.id}-pages`}>Pages counted ({i.pages} listed)</label><input id={`${i.id}-pages`} name={`${i.id}-pages`} type="number" min={1} max={5000} inputMode="numeric" required /></div>}
      <div><label htmlFor={`${i.id}-cond`}>Condition</label><select id={`${i.id}-cond`} name={`${i.id}-cond`} defaultValue="good"><option value="good">Good</option><option value="damaged">Damaged</option><option value="seal_broken">Seal broken</option></select></div>
      <div><label htmlFor={`${i.id}-note`}>Remarks{off && why ? '' : ' (optional)'}</label><input id={`${i.id}-note`} name={`${i.id}-note`} maxLength={500} required={off && why} /></div></div></fieldset>; })}</>;
}
