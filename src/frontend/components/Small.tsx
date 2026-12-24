'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { announce, lastNote, send, upload, type Note } from './api.ts';
export function LoginForm({ people }: { people: { username: string; role: string }[] }) {
  const router = useRouter(), [name, setName] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [showPw, setShowPw] = useState(false);
  return <form className="form" onSubmit={async e => { e.preventDefault(); setBusy(true); setMsg(''); try { await send('/api/login', { username: name, password: new FormData(e.currentTarget).get('password') }); router.push('/'); router.refresh(); } catch (x) { setMsg((x as Error).message); setBusy(false); } }}>
    {people.length > 0 && <div><label htmlFor="who">Demo person</label><select id="who" value={people.some(p => p.username === name) ? name : ''} onChange={e => setName(e.target.value)}><option value="">Choose a role to try</option>{people.map(p => <option key={p.username} value={p.username}>{p.role}</option>)}</select></div>}
    <div><label htmlFor="u">Username</label><input id="u" value={name} onChange={e => setName(e.target.value)} autoComplete="username" autoCapitalize="none" required /></div>
    <div><label htmlFor="p">Password</label><div className="pw-wrap"><input id="p" name="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" required /><button type="button" className="pw-toggle" aria-pressed={showPw} aria-label={showPw ? 'Hide typed characters' : 'Show typed characters'} onClick={() => setShowPw(v => !v)}>{showPw ? 'Hide' : 'Show'}</button></div></div>
    {msg && <p className="msg" role="alert">{msg}</p>}<button className="btn pri" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
  </form>;
}
export function Notice() {
  const [n, setN] = useState<Note>();
  useEffect(() => { const read = () => setN(lastNote()); read(); addEventListener('tugon-note', read); return () => removeEventListener('tugon-note', read); }, []);
  useEffect(() => { if (!n) return; const t = setTimeout(() => announce(), 20_000); return () => clearTimeout(t); }, [n]);
  return <div className="toast" role="status" aria-live="polite">{n && <div className={`msg row ${n.warn ? 'warn' : 'good'}`}><span className="grow">{n.text}</span><button type="button" className="btn quiet" onClick={() => announce()}>Dismiss</button></div>}</div>;
}
export const SignOut = () => <button type="button" className="btn quiet" onClick={async () => { await send('/api/logout', {}).catch(() => {}); location.href = '/login'; }}>Sign out</button>;
export const PrintButton = ({ label = 'Print' }: { label?: string }) => <button type="button" className="btn pri" onClick={() => window.print()}>{label}</button>;
export function AddFile({ caseId, replaces, label }: { caseId: string; replaces?: string; label: string }) {
  const router = useRouter(), [msg, setMsg] = useState('');
  return <div><label className="btn quiet" style={{ marginBottom: 0 }}>{label}<input type="file" className="sr" style={{ minHeight: 0, width: 1 }} accept=".pdf,.docx,.xlsx,.pptx,.doc,.xls,.ppt,.jpg,.jpeg,.png" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; setMsg('Sending…'); try { await upload(caseId, f, replaces); setMsg(''); router.refresh(); } catch (x) { setMsg((x as Error).message); } }} /></label>{msg && <p className="msg" role="alert">{msg}</p>}</div>;
}
/** The "As of" date. It keeps the current screen and filters. */
export function AsOf({ value, today, params, path }: { value: string; today: string; params: Record<string, string | undefined>; path: string }) {
  const router = useRouter(), go = (d: string) => { const q = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && !['asof', 'page'].includes(k)) as [string, string][]); if (d && d < today) q.set('asof', d); router.push(`${path}?${q}`); };
  const typing = useRef(false), use = (v: string) => { typing.current = false; if (/^20\d\d-/.test(v) && v !== value) go(v); }; /* typed dates wait for Enter or for leaving the field, because each digit is already a valid date */
  return <><input type="date" aria-label="As of date" defaultValue={value} key={value} max={today} onPointerDown={() => { typing.current = false; }} onKeyDown={e => { if (e.key === 'Enter') use(e.currentTarget.value); else if (e.key !== 'Tab') typing.current = true; }} onChange={e => { if (!typing.current) use(e.target.value); }} onBlur={e => use(e.target.value)} />{value !== today && <button type="button" className="btn" onClick={() => go('')}>Today</button>}</>;
}
