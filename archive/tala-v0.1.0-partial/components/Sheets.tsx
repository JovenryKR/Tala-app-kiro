import type { Layout } from '../server/letter.ts';
/** Draws the same page model that the PDF uses, in millimetres. */
export function Sheets({ layout: l, fit = true }: { layout: Layout; fit?: boolean }) {
  return <div className={fit ? 'sheets fit' : 'sheets'} tabIndex={0} role="region" aria-label="Letter preview">{l.pages.map((p, i) => <svg key={i} className="sheet" viewBox={`0 0 ${l.w} ${l.h}`} width={`${l.w}mm`} height={`${l.h}mm`} role="img" aria-label={`Page ${i + 1} of ${l.pages.length}`}>
    {p.rules.map((r, k) => <line key={k} x1={r.x1} x2={r.x2} y1={r.y} y2={r.y} stroke="#222" strokeWidth=".3" />)}
    {p.lines.map((t, k) => <text key={k} x={t.x} y={t.y} fontSize={t.size * 25.4 / 72} fontWeight={t.bold ? 700 : 400} fill="#111" xmlSpace="preserve">{t.text}</text>)}
  </svg>)}</div>;
}
