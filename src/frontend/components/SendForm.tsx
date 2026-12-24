'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { send, newKey } from './api.ts';
interface Opt { value: string; label: string }
interface Props { caseId: string; restricted: boolean; offices: Opt[]; carriers: Opt[]; letters: { versionId: string; title: string; signed: boolean; pages: number; to: { officeId: string; name: string }[]; waiting: string[]; moving: { to: string; ref: string }[] }[]; held: { id: string; label: string }[]; problems: (Opt & { destinationId: string; addressee: string })[] }
export function SendForm({ caseId, restricted, offices, carriers, letters, held, problems }: Props) {
  const router = useRouter(), targets = letters.flatMap(l => l.to.map(r => ({ ...r, l, done: !l.waiting.includes(`${r.officeId} ${r.name}`), moving: l.moving.find(m => m.to === `${r.officeId} ${r.name}`)?.ref }))), first = targets.findIndex(t => !t.done && !t.moving);
  const [mode, setMode] = useState(first >= 0 ? String(first) : 'action'), [follows, setFollows] = useState(''), [pick, setPick] = useState<Record<string, boolean>>(first >= 0 ? { [targets[first].l.versionId]: true } : {}), [extra, setExtra] = useState<{ d: string; p: string }[]>([]), [carrier, setCarrier] = useState(carriers[0]?.value ?? ''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [key] = useState(() => newKey());
  const target = mode === 'action' ? undefined : targets[Number(mode)], prob = problems.find(p => p.value === follows);
  return <form className="panel form" style={{ maxWidth: 820 }} onSubmit={async e => {
    e.preventDefault(); setBusy(true); setMsg(''); const d = new FormData(e.currentTarget);
    try {
      const items = [...letters.filter(l => pick[l.versionId]).map(l => ({ description: l.title, pages: l.pages, versionId: l.versionId })), ...held.filter(h => pick[h.id]).map(h => ({ itemId: h.id })), ...extra.filter(x => x.d.trim()).map(x => ({ description: x.d.trim(), pages: Number(x.p) }))];
      const r = await send('/api/do/dispatch.create', { caseId, purpose: target ? 'release' : 'routing', destinationId: target?.officeId ?? d.get('dest'), addressee: target?.name ?? String(d.get('to')).trim(), ...(carrier === 'other' ? { carrierName: String(d.get('courier')).trim() } : { carrierId: carrier }), sealed: restricted || d.get('sealed') === 'on', follows: follows || null, items }, key);
      router.push(`/slip/${r.transmittalId}`);
    } catch (x) { setMsg((x as Error).message); setBusy(false); }
  }}>
    <fieldset><legend>Where it goes</legend>{targets.map((t, i) => <label key={i} className="tick"><input type="radio" name="mode" disabled={!!t.moving} checked={mode === String(i)} onChange={() => { setMode(String(i)); setPick({ [t.l.versionId]: true }); }} />Deliver {t.l.title} to {t.name}{t.moving ? ` (in transit on ${t.moving})` : t.done ? ' (already received)' : ''}</label>)}<label className="tick"><input type="radio" name="mode" checked={mode === 'action'} onChange={() => { setMode('action'); setPick({}); }} />Send for action to an office, not as final delivery</label>
      {!target && <div className="pair" key={follows}><div><label htmlFor="dest">Destination</label><select id="dest" name="dest" required defaultValue={prob?.destinationId ?? ''}><option value="">Choose an office</option>{offices.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div><div><label htmlFor="to">For whom</label><input id="to" name="to" required defaultValue={prob?.addressee} /></div></div>}</fieldset>
    {problems.length > 0 && <div><label htmlFor="fo">This follows up a delivery with problems (optional)</label><select id="fo" value={follows} onChange={e => setFollows(e.target.value)}><option value="">No</option>{problems.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>}
    <fieldset><legend>Items</legend>{letters.map(l => <label key={l.versionId} className="tick"><input type="checkbox" checked={!!pick[l.versionId]} onChange={e => setPick({ ...pick, [l.versionId]: e.target.checked })} />{l.title}, {l.pages} {l.pages === 1 ? 'page' : 'pages'}, {l.signed ? 'signed' : 'cleared'}</label>)}{held.map(h => <label key={h.id} className="tick"><input type="checkbox" checked={!!pick[h.id]} onChange={e => setPick({ ...pick, [h.id]: e.target.checked })} />{h.label} (already on record)</label>)}
      {extra.map((x, i) => <div key={i} className="pair"><div><label htmlFor={`d${i}`}>Item</label><input id={`d${i}`} value={x.d} required onChange={e => setExtra(extra.map((y, k) => (k === i ? { ...y, d: e.target.value } : y)))} /></div><div><label htmlFor={`p${i}`}>Pages</label><input id={`p${i}`} type="number" min={1} required value={x.p} onChange={e => setExtra(extra.map((y, k) => (k === i ? { ...y, p: e.target.value } : y)))} /></div></div>)}
      <div><button type="button" className="btn quiet" onClick={() => setExtra([...extra, { d: '', p: '1' }])}>Add an enclosure or other paper</button></div></fieldset>
    <div className="pair"><div><label htmlFor="ca">Carried by</label><select id="ca" value={carrier} onChange={e => setCarrier(e.target.value)}>{carriers.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}<option value="other">Outside courier</option></select></div>{carrier === 'other' && <div><label htmlFor="co">Name of the courier</label><input id="co" name="courier" required /></div>}</div>
    <label className="tick"><input type="checkbox" name="sealed" disabled={restricted} defaultChecked={restricted} />Sealed envelope. The carrier and receiver see only the reference and destination.</label>
    {msg && <p className="msg" role="alert">{msg}</p>}<div><button className="btn pri" disabled={busy}>{busy ? 'Recording…' : 'Create transmittal'}</button></div>
  </form>;
}
