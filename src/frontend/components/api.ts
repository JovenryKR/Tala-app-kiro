'use client';
/** randomUUID exists only on https pages and localhost. Phones on the office network need this. */
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
export async function send(url: string, body: unknown, key: string = newKey()): Promise<any> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({ error: 'The server did not answer properly. Try again.' }));
  if (r.status === 401 && !url.endsWith('/login')) location.href = '/login';
  if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status });
  return j;
}
export async function upload(caseId: string, file: File, replaces?: string): Promise<string> {
  const f = new FormData(); f.set('caseId', caseId); f.set('file', file); if (replaces) f.set('replaces', replaces);
  const r = await fetch('/api/upload', { method: 'POST', body: f }), j = await r.json().catch(() => ({ error: 'The file could not be sent.' }));
  if (!r.ok) throw new Error(j.error);
  return j.fileId;
}
/** A short message that stays on screen while the page behind it refreshes. */
export interface Note { text: string; warn?: boolean }
let note: Note | undefined;
export const lastNote = () => note;
export const announce = (n?: Note) => { note = n; dispatchEvent(new Event('tugon-note')); };
export const manilaIso = (local: string) => `${local}:00+08:00`;
