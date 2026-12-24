'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { send } from './api.ts';
import { ItemLines, readLines } from './ItemLines.tsx';
interface Item { id: string; description: string; pages: number | null }
/** Sends once and keeps every answer on the screen when there is no connection. */
function useQr(token: string) {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const go = async (body: unknown) => { setBusy(true); setMsg(''); try { await send(`/api/r/${token}`, body); router.refresh(); } catch (x) { const e = x as Error & { status?: number }; setMsg(e.status ? e.message : 'There is no connection. Nothing was recorded. Your answers are still here, so try again when you are connected.'); } setBusy(false); };
  return { busy, msg, go };
}
const Who = ({ what }: { what: string }) => <div className="pair"><div><label htmlFor="name">Your full name</label><input id="name" name="name" required minLength={3} maxLength={150} autoComplete="name" /></div><div><label htmlFor="position">Your position</label><input id="position" name="position" required minLength={2} maxLength={150} /><p className="hint">{what}</p></div></div>;
export function QrReceive({ token, items, sealed }: { token: string; items: Item[]; sealed: boolean }) {
  const q = useQr(token);
  return <form className="form" onSubmit={e => { e.preventDefault(); const d = new FormData(e.currentTarget); void q.go({ action: 'receive', name: d.get('name'), position: d.get('position'), items: readLines(d, items, sealed) }); }}>
    <ItemLines items={items} sealed={sealed} yes="Received" no="Missing or not accepted" /><Who what="HDMP sees your name, your position and the time." />
    {q.msg && <p className="msg" role="alert">{q.msg}</p>}<button className="btn pri big" disabled={q.busy}>{q.busy ? 'Recording…' : 'Confirm receipt'}</button></form>;
}
export function QrReturn({ token, items }: { token: string; items: Item[] }) {
  const q = useQr(token);
  return <form className="form" onSubmit={e => { e.preventDefault(); const d = new FormData(e.currentTarget); void q.go({ action: 'return', name: d.get('name'), position: d.get('position'), carriedBy: d.get('carrier'), items: d.getAll('item') }); }}>
    <fieldset><legend>What you are sending back</legend>{items.map(i => <label key={i.id} className="tick"><input type="checkbox" name="item" value={i.id} defaultChecked />{i.description}{i.pages && `, ${i.pages} ${i.pages === 1 ? 'page' : 'pages'}`}</label>)}</fieldset>
    <Who what="The person who hands the paper over." /><div><label htmlFor="carrier">Who will carry it</label><input id="carrier" name="carrier" required minLength={3} maxLength={150} /></div>
    {q.msg && <p className="msg" role="alert">{q.msg}</p>}<button className="btn pri big" disabled={q.busy}>{q.busy ? 'Recording…' : 'Record that it is on its way back'}</button></form>;
}
