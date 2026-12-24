'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { announce, newKey, send } from './api.ts';
import { ItemLines, readLines } from './ItemLines.tsx';
/** HDMP confirms what came back from the other office. */
export function ReturnForm({ caseId, transmittalId, reference, items, sealed, told }: { caseId: string; transmittalId: string; reference: string; items: { id: string; description: string; pages: number | null }[]; sealed: boolean; told: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [key] = useState(newKey);
  return <form className="form" onSubmit={async e => { e.preventDefault(); setBusy(true); setMsg(''); const d = new FormData(e.currentTarget);
    try { const r = await send('/api/do/dispatch.return', { caseId, transmittalId, items: readLines(d, items, sealed) }, key); announce({ warn: !r.complete, text: r.complete ? `${reference}: the paper is back with HDMP.` : `${reference}: the return is recorded, with problems to resolve.` }); router.refresh(); } catch (x) { setMsg((x as Error).message); } setBusy(false); }}>
    <ItemLines items={items} sealed={sealed} yes="Came back" no={told ? 'Did not arrive' : 'Still with the office'} why={told} />
    {msg && <p className="msg" role="alert">{msg}</p>}<div><button className="btn pri" disabled={busy}>{busy ? 'Recording…' : 'Confirm the return'}</button></div></form>;
}
