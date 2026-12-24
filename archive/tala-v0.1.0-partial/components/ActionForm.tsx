'use client';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { announce, manilaIso, send, upload, newKey } from './api.ts';

export interface Field { name: string; label: string; type: 'text' | 'textarea' | 'date' | 'datetime' | 'select' | 'check' | 'people' | 'file' | 'number' | 'password'; options?: { value: string; label: string }[]; required?: boolean; hint?: string; value?: string; max?: string; values?: string[]; omitEmpty?: boolean }
interface Props { command: string; label: string; fixed?: Record<string, unknown>; fields?: Field[]; submit?: string; primary?: boolean; danger?: boolean; caseId?: string; always?: boolean; confirm?: string; done?: string; goTo?: string; nest?: string }
/** One form for every simple action: it sends a command, shows the answer, and refreshes the page. */
export function ActionForm({ command, label, fixed = {}, fields = [], submit, primary, danger, caseId, always, confirm, done, goTo, nest }: Props) {
  const router = useRouter(), id = useId(), [busy, setBusy] = useState(false), [msg, setMsg] = useState<string>(), sent = useRef<{ file: File; id: string }>(undefined), box = useRef<HTMLDetailsElement>(null), key = useRef<{ body: string; key: string }>(undefined);
  async function go(form: HTMLFormElement | null) {
    setBusy(true); setMsg(undefined); announce();
    try {
      const values: Record<string, unknown> = {}, d = form ? new FormData(form) : new FormData();
      for (const f of fields) {
        if (f.type === 'check') values[f.name] = d.get(f.name) === 'on';
        else if (f.type === 'people') values[f.name] = d.getAll(f.name);
        else if (f.type === 'file') { const x = d.get(f.name) as File; if (x?.size) { if (sent.current?.file !== x) sent.current = { file: x, id: await upload(caseId!, x) }; values[f.name] = sent.current.id; } } /* a corrected retry does not store the file twice */
        else { const v = String(d.get(f.name) ?? '').trim(); if (v) values[f.name] = f.type === 'number' ? Number(v) : f.type === 'datetime' ? manilaIso(v) : v; }
      }
      const body = nest ? { ...fixed, [nest]: values } : { ...fixed, ...values }, text = JSON.stringify(body);
      if (key.current?.body !== text) key.current = { body: text, key: newKey() }; // a retry of the same request keeps its key
      const r = await send(`/api/do/${command}`, body, key.current.key);
      key.current = undefined; form?.reset(); if (box.current) box.current.open = false;
      sent.current = undefined; if (done || r.reference) announce({ text: [done, r.reference].filter(Boolean).join(' ') });
      if (goTo) router.push(goTo); else router.refresh();
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  const note = msg && <p className="msg" role="alert">{msg}</p>;
  const cls = primary ? 'btn pri' : danger ? 'btn danger' : 'btn';
  if (!fields.length) return <div className="form" style={{ gap: 6 }}><button type="button" className={cls} disabled={busy} onClick={() => { if (!confirm || window.confirm(confirm)) void go(null); }}>{busy ? 'Working…' : label}</button>{note}</div>;
  const form = <form className="form" onSubmit={e => { e.preventDefault(); if (!confirm || window.confirm(confirm)) void go(e.currentTarget); }}>
    {fields.map(f => <div key={f.name}>
      {f.type === 'check' ? <label className="tick"><input type="checkbox" name={f.name} required={f.required} defaultChecked={f.value === 'on'} />{f.label}</label>
        : f.type === 'people' ? <fieldset><legend>{f.label}</legend>{f.options!.map(o => <label key={o.value} className="tick"><input type="checkbox" name={f.name} value={o.value} defaultChecked={f.values?.includes(o.value)} />{o.label}</label>)}</fieldset>
        : <><label htmlFor={id + f.name}>{f.label}{!f.required && <span className="mut"> (optional)</span>}</label>
          {f.type === 'textarea' ? <textarea id={id + f.name} name={f.name} required={f.required} defaultValue={f.value} />
            : f.type === 'select' ? <select id={id + f.name} name={f.name} required={f.required} defaultValue={f.value ?? ''}>{!f.value && <option value="">Choose</option>}{f.options!.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            : <input id={id + f.name} name={f.name} required={f.required} defaultValue={f.value} max={f.max} type={f.type === 'datetime' ? 'datetime-local' : f.type} autoComplete={f.type === 'password' ? 'new-password' : 'off'} accept={f.type === 'file' ? '.pdf,.docx,.xlsx,.pptx,.doc,.xls,.ppt,.jpg,.jpeg,.png' : undefined} />}</>}
      {f.hint && <p className="hint">{f.hint}</p>}
    </div>)}
    {note}<div className="row"><button className={danger ? 'btn danger' : 'btn pri'} disabled={busy}>{busy ? 'Saving…' : submit ?? label}</button>{!always && <button type="button" className="btn quiet" onClick={() => { if (box.current) box.current.open = false; setMsg(undefined); }}>Cancel</button>}</div>
  </form>;
  return always ? form : <details className="act" ref={box}><summary className={cls}>{label}</summary>{form}</details>;
}
