'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { manilaIso, send } from './api.ts';
interface Opt { value: string; label: string }
interface Type extends Opt { facts: { key: string; label: string; initial: string; options: Opt[] }[] }
interface Props { services: { key: string; name: string; restricted: boolean; types: Type[]; people: Opt[] }[]; offices: Opt[]; channels: Opt[]; staff: boolean; liaison: boolean }
export function IntakeForm({ services, offices, channels, staff, liaison }: Props) {
  const router = useRouter(), [svc, setSvc] = useState(''), [type, setType] = useState(''), [msg, setMsg] = useState<{ ok: boolean; text: string }>(), [busy, setBusy] = useState(false), [n, setN] = useState(0), s = services.find(x => x.key === svc), t = s?.types.find(x => x.value === type);
  return <form key={n} className="form" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setMsg(undefined); const d = new FormData(e.currentTarget), g = (k: string) => String(d.get(k) ?? '').trim();
    try {
      await send('/api/do/intake.submit', { service: svc, letterType: type, subject: g('subject'), details: g('details') || undefined, originOfficeId: g('office') || null, originName: g('origin') || undefined, channel: g('channel'), originalArrival: g('arrival') ? manilaIso(g('arrival')) : null, receivedAt: g('received') ? manilaIso(g('received')) : null, facts: Object.fromEntries((t?.facts ?? []).map(f => [f.key, g(`f-${f.key}`)])), members: d.getAll('members') });
      setMsg({ ok: true, text: 'Submitted. Records will check it and give it a reference.' }); setSvc(''); setType(''); setN(n + 1); router.refresh();
    } catch (x) { setMsg({ ok: false, text: (x as Error).message }); } setBusy(false);
  }}>
    {msg && <p className={msg.ok ? 'msg good' : 'msg'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
    <div className="pair"><div><label htmlFor="svc">Service</label><select id="svc" required value={svc} onChange={e => { setSvc(e.target.value); setType(''); }}><option value="">Choose</option>{services.map(x => <option key={x.key} value={x.key}>{x.name}</option>)}</select></div><div><label htmlFor="ty">Letter type</label><select id="ty" required value={type} disabled={!s} onChange={e => setType(e.target.value)}><option value="">Choose</option>{s?.types.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></div></div>
    <div><label htmlFor="su">Subject</label><input id="su" name="subject" required minLength={3} maxLength={200} /></div>
    <div className="pair"><div><label htmlFor="of">Requesting office{staff && ' (optional)'}</label><select id="of" name="office" required={!staff} defaultValue={staff ? '' : offices[0]?.value}>{staff && <option value="">Not on the list</option>}{offices.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div><div><label htmlFor="or">Name of the requester{!staff && ' (optional)'}</label><input id="or" name="origin" /><p className="hint">Leave blank to use the name of the office.</p></div></div>
    <div className="pair"><div><label htmlFor="ch">How it arrived</label><select id="ch" name="channel" required defaultValue={staff ? '' : 'email'}>{staff && <option value="">Choose</option>}{channels.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div><div><label htmlFor="ar">Original arrival (optional)</label><input id="ar" name="arrival" type="datetime-local" /></div>{staff && <div><label htmlFor="re">Official receipt (optional)</label><input id="re" name="received" type="datetime-local" />{!liaison && <p className="hint">Leave blank for hospital requests. The Liaison records it.</p>}</div>}</div>
    {t?.facts.map(f => <div key={f.key}><label htmlFor={`f-${f.key}`}>{f.label}</label><select id={`f-${f.key}`} name={`f-${f.key}`} defaultValue={f.initial}>{f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>)}
    {s?.restricted && <fieldset><legend>People who may know about this case</legend><p className="hint">You are included. Name at least one Records person, who will register it.</p>{s.people.map(o => <label key={o.value} className="tick"><input type="checkbox" name="members" value={o.value} />{o.label}</label>)}</fieldset>}
    <div><label htmlFor="de">Instructions or details (optional)</label><textarea id="de" name="details" /></div>
    <div><button className="btn pri" disabled={busy}>{busy ? 'Submitting…' : 'Submit entry'}</button></div>
  </form>;
}
