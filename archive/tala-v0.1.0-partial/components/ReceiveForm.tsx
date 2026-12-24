'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { announce, send, newKey } from './api.ts';

interface Item { id: string; description: string; pages: number | null }
interface Waiting { by: string; reference: string; body: unknown; key: string }
const BOX = 'tugon-waiting-receipts';
const waiting = (): Waiting[] => { try { return JSON.parse(localStorage.getItem(BOX) ?? '[]'); } catch { return []; } };
const keep = (w: Waiting[]) => localStorage.setItem(BOX, JSON.stringify(w));

/** Receipts made without a connection wait on this device. They count only after the server confirms them. */
export function WaitingReceipts({ user }: { user: string }) {
  const router = useRouter(), [list, setList] = useState<Waiting[]>([]);
  useEffect(() => {
    const mine = () => waiting().filter(w => w.by === user), read = () => setList(mine()); /* never send another person's receipt */
    const go = async () => { for (const w of mine()) { try { await send('/api/do/dispatch.receive', w.body, w.key); announce({ text: `${w.reference} is now confirmed.` }); } catch (e) { const s = (e as { status?: number }).status; if (!s || s === 401 || s >= 500) { read(); return; } /* keep it: no answer, signed out, or a server fault */ announce({ text: `${w.reference} was not accepted: ${(e as Error).message}`, warn: true }); } keep(waiting().filter(x => x.key !== w.key)); read(); router.refresh(); } };
    read(); void go(); addEventListener('online', go); addEventListener('tugon-waiting', read);
    return () => { removeEventListener('online', go); removeEventListener('tugon-waiting', read); };
  }, [router, user]);
  return <>{list.length > 0 && <div className="msg warn" role="status">Not confirmed yet: {list.map(w => w.reference).join(', ')}. It is saved on this device only. TALA will send it when the connection returns, while you are signed in.</div>}</>;
}
export function ReceiveForm({ reference, items, sealed, copy, user = '' }: { user?: string; reference: string; items: Item[]; sealed: boolean; copy?: { caseId: string; transmittalId: string } }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string }>(), [refused, setRefused] = useState<Record<string, boolean>>({}), [key] = useState(() => newKey());
  if (msg?.ok) return <p className="msg warn" role="status">{msg.text}</p>;
  return <form className="form" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setMsg(undefined);
    const d = new FormData(e.currentTarget), lines = items.map(i => ({ id: i.id, accepted: d.get(`${i.id}-ok`) !== 'no', pages: sealed || refused[i.id] ? null : Number(d.get(`${i.id}-pages`)), condition: d.get(`${i.id}-cond`), remarks: String(d.get(`${i.id}-note`) ?? '') })), remarks = String(d.get('remarks') ?? '');
    const body = copy ? { ...copy, receiverName: d.get('who'), proof: d.get('proof'), items: lines, remarks } : { reference, items: lines, remarks };
    try {
      const r = await send(`/api/do/${copy ? 'dispatch.receiveCopy' : 'dispatch.receive'}`, body, key);
      announce({ warn: r.complete === false, text: r.already ? `${reference} was already received. Nothing changed.` : r.complete === false ? `${reference} is recorded. The problems were sent to the Legal Services staff.` : `${reference} is recorded as received.` }); router.refresh();
    } catch (x) {
      const s = (x as { status?: number }).status; if ((!s || s === 401) && !copy) { keep([...waiting().filter(w => w.key !== key), { by: user, reference, body, key }]); dispatchEvent(new Event('tugon-waiting')); setMsg({ ok: true, text: `Not confirmed yet. Your answers for ${reference} are saved on this device and will be sent when the connection returns.` }); } else setMsg({ ok: false, text: (x as Error).message });
    }
    setBusy(false);
  }}>
    {copy && <div className="pair"><div><label htmlFor={`${reference}-who`}>Name on the signed receiving copy</label><input id={`${reference}-who`} name="who" required /></div><div><label htmlFor={`${reference}-proof`}>What the copy shows</label><input id={`${reference}-proof`} name="proof" required placeholder="Signed and stamped, 3 August" /></div></div>}
    {items.map(i => <fieldset key={i.id}><legend>{i.description}</legend>
      <div className="row"><label className="tick"><input type="radio" name={`${i.id}-ok`} value="yes" defaultChecked onChange={() => setRefused(r => ({ ...r, [i.id]: false }))} />Received</label><label className="tick"><input type="radio" name={`${i.id}-ok`} value="no" onChange={() => setRefused(r => ({ ...r, [i.id]: true }))} />Missing or not accepted</label></div>
      <div className="pair">{!sealed && !refused[i.id] && <div><label htmlFor={`${i.id}-pages`}>Pages counted ({i.pages} listed)</label><input id={`${i.id}-pages`} name={`${i.id}-pages`} type="number" min={1} max={5000} inputMode="numeric" required /></div>}
        <div><label htmlFor={`${i.id}-cond`}>Condition</label><select id={`${i.id}-cond`} name={`${i.id}-cond`} defaultValue="good"><option value="good">Good</option><option value="damaged">Damaged</option><option value="seal_broken">Seal broken</option></select></div>
        <div><label htmlFor={`${i.id}-note`}>Remarks{refused[i.id] ? '' : ' (optional)'}</label><input id={`${i.id}-note`} name={`${i.id}-note`} required={!!refused[i.id]} /></div></div>
    </fieldset>)}
    {msg && <p className="msg" role="alert">{msg.text}</p>}
    <div><button className="btn pri" disabled={busy}>{busy ? 'Recording…' : 'Confirm receipt'}</button></div>
  </form>;
}
/** Reads the QR code from a photo, so it works in every phone browser. */
export function FindPackage() {
  const router = useRouter(), [msg, setMsg] = useState('');
  const open = (v: string) => router.push(`/receive?ref=${encodeURIComponent(v)}`);
  async function photo(f?: File) {
    if (!f) return; setMsg('Reading the photo…');
    const [{ default: jsQR }, img] = await Promise.all([import('jsqr'), createImageBitmap(f)]), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0, c.width, c.height); const code = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data;
    if (!code) return setMsg('No QR code was found. Take the photo closer, or type the reference.');
    let v = code; try { const u = new URL(code); v = u.searchParams.get('ref') ?? u.pathname.match(/^\/r\/([\w-]+)$/)?.[1] ?? code; } catch { /* a plain reference */ } setMsg(''); open(v);
  }
  return <form className="form" onSubmit={e => { e.preventDefault(); open(String(new FormData(e.currentTarget).get('ref'))); }}>
    <div className="row" style={{ alignItems: 'end' }}><div className="grow"><label htmlFor="ref">Transmittal reference</label><input id="ref" name="ref" placeholder="TR-2026-00012" autoCapitalize="characters" required /></div><button className="btn pri">Open</button>
      <label className="btn" style={{ marginBottom: 0 }}>Photograph the QR code<input type="file" accept="image/*" capture="environment" className="sr" style={{ minHeight: 0, width: 1 }} onChange={e => void photo(e.target.files?.[0])} /></label></div>
    {msg && <p className="msg info" role="status">{msg}</p>}
  </form>;
}
