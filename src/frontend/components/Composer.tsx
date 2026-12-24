'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Layout } from '../server/letter.ts';
import { send } from './api.ts';
import { Sheets } from './Sheets.tsx';

interface Opt { value: string; label: string }
interface Start { letterType: string; body: string; paper: 'A4' | 'LONG'; subject: string; recipients: { officeId: string; name: string }[] }
/** Only the body is free text. The header, reference, date and signatory come from the record and the settings. */
export function Composer({ caseId, letterId, version, choices, offices, start, submit }: { caseId: string; letterId: string | null; version: number; choices: Opt[]; offices: Opt[]; start: Start; submit: { stepId: string; outcome: string } | null }) {
  const router = useRouter(), [f, setF] = useState(start), [page, setPage] = useState<Layout>(), [warn, setWarn] = useState(''), [msg, setMsg] = useState<{ ok: boolean; text: string }>(), [busy, setBusy] = useState(false), [fit, setFit] = useState(true), saved = useRef({ id: letterId, version, text: JSON.stringify(start) });
  const dirty = JSON.stringify(f) !== saved.current.text, set = (c: Partial<Start>) => { setF(x => ({ ...x, ...c })); setMsg(undefined); };
  const draft = () => ({ caseId, documentId: saved.current.id, baseVersion: saved.current.version, ...f });
  useEffect(() => {
    let live = true; const t = setTimeout(async () => { try { const l = await send('/api/preview', draft()); if (live) { setPage(l); setWarn(''); } } catch (e) { if (live) setWarn((e as Error).message); } }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [f]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h); }, [dirty]);
  useEffect(() => { // links and the Back button inside TALA do not reload the page, so they need their own question
    if (!dirty) return; const ask = () => window.confirm('Your changes are not saved. Leave without saving?'), nav = (window as unknown as { navigation?: EventTarget }).navigation;
    const click = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null; if (a && a.target !== '_blank' && !e.metaKey && !e.ctrlKey && !ask()) { e.preventDefault(); e.stopPropagation(); } };
    const back = (e: Event) => { const x = e as Event & { navigationType: string }; if (x.navigationType === 'traverse' && x.cancelable && !ask()) x.preventDefault(); };
    document.addEventListener('click', click, true); nav?.addEventListener('navigate', back); return () => { document.removeEventListener('click', click, true); nav?.removeEventListener('navigate', back); };
  }, [dirty]);
  async function save(then: boolean) {
    setBusy(true); setMsg(undefined);
    try {
      if (dirty || !saved.current.id) { const r = await send('/api/do/letter.save', draft()); saved.current = { id: r.documentId, version: r.version, text: JSON.stringify(f) }; setMsg({ ok: true, text: r.unchanged ? 'Nothing changed, so no new version was made.' : `Version ${r.version} is saved.` }); }
      if (then) { await send('/api/do/case.advance', { caseId, stepId: submit!.stepId, outcome: submit!.outcome }); router.push(`/case/${caseId}`); }
      else if (!letterId) router.replace(`/case/${caseId}/letter/${saved.current.id}`); else router.refresh();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  }
  return <div className="compose">
    <form className="panel form" onSubmit={e => { e.preventDefault(); void save(false); }}>
      <div className="pair"><div><label htmlFor="lt">Letter type</label><select id="lt" value={f.letterType} disabled={!!letterId} onChange={e => set({ letterType: e.target.value })}>{choices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div><div><label htmlFor="pp">Paper</label><select id="pp" value={f.paper} onChange={e => set({ paper: e.target.value as 'A4' })}><option value="A4">A4 (210 × 297 mm)</option><option value="LONG">Long (8.5 × 13 in)</option></select></div></div>
      <div><label htmlFor="sj">Subject</label><input id="sj" value={f.subject} onChange={e => set({ subject: e.target.value })} required maxLength={200} /></div>
      <fieldset><legend>Recipients</legend>{f.recipients.map((r, i) => <div key={i} className="pair"><div><label htmlFor={`o${i}`}>Office</label><select id={`o${i}`} required value={r.officeId} onChange={e => set({ recipients: f.recipients.map((x, k) => (k === i ? { officeId: e.target.value, name: !x.name || offices.some(o => o.label === x.name) ? offices.find(o => o.value === e.target.value)?.label ?? '' : x.name } : x)) })}><option value="">Choose an office</option>{offices.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div><div><label htmlFor={`n${i}`}>Name on the letter</label><input id={`n${i}`} required value={r.name} onChange={e => set({ recipients: f.recipients.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} /></div>{f.recipients.length > 1 && <div style={{ alignSelf: 'end' }}><button type="button" className="btn quiet" onClick={() => set({ recipients: f.recipients.filter((_, k) => k !== i) })}>Remove</button></div>}</div>)}
        <div><button type="button" className="btn quiet" onClick={() => set({ recipients: [...f.recipients, { officeId: '', name: '' }] })}>Add a recipient</button></div></fieldset>
      <div><label htmlFor="bd">Body of the letter</label><textarea id="bd" style={{ minHeight: 340 }} value={f.body} onChange={e => set({ body: e.target.value })} required /><p className="hint">Type only the body. TALA adds the header, reference, date and signature block. Leave an empty line between paragraphs.</p></div>
      {msg && <p className={msg.ok ? 'msg good' : 'msg'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
      <div className="row"><button className={submit ? 'btn' : 'btn pri'} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>{submit && <button type="button" className="btn pri" disabled={busy || !f.body.trim()} onClick={() => void save(true)}>Save and submit for review</button>}{dirty ? <span className="tag soon">Unsaved changes</span> : saved.current.version ? <span className="tag ok">Version {saved.current.version} saved</span> : null}</div>
    </form>
    <div className="stack compose-preview" style={{ gap: 10 }}><div className="row"><h2 className="grow" style={{ fontSize: 18 }}>Preview{page ? `, ${page.pages.length} ${page.pages.length === 1 ? 'page' : 'pages'}` : ''}</h2><button type="button" className="btn quiet" onClick={() => setFit(!fit)}>{fit ? 'Actual size' : 'Fit to width'}</button></div>{warn && <p className="msg warn" role="status">{warn}</p>}{page && <Sheets layout={page} fit={fit} />}</div>
  </div>;
}
