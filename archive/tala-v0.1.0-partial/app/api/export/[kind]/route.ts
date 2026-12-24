import { type NextRequest } from 'next/server';
import { fail, signedIn } from '../../../../web/http.ts';
import { asUser } from '../../../../server/db.ts';
import * as Q from '../../../../server/queries.ts';
import { csv } from '../../../../lib/csv.ts';
import { isDate, manilaDate, stamp } from '../../../../lib/time.ts';
import { notFound } from '../../../../lib/errors.ts';
import { isId } from '../../../../web/session.ts';
import { timelinessLabel } from '../../../../web/words.ts';
const MAX = 20_000;
/** Exports read the same queries as the screens, so they can never show more. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  try {
    const actor = await signedIn(req), { kind } = await params, s = req.nextUrl.searchParams, g = (k: string) => s.get(k)?.replaceAll('\0', '') || undefined, who = ['me', 'all', 'none'].includes(g('who') ?? '') || isId.test(g('who') ?? '') ? g('who')! : 'me', now = new Date();
    const text = await asUser(actor, now, async ctx => {
      const { at } = Q.moment(now, isDate(g('asof')) ? g('asof') : undefined), type = (k: string) => ctx.cfg.find('letter_type', k)?.payload.name ?? k, d = (x: Date | null) => (x ? stamp(x) : '');
      if (kind === 'cases') { const ind = g('ind'), r = await Q.register(ctx, at, { service: g('s'), type: g('type'), ind: Q.isIndicator(ind) ? ind : undefined, step: g('step'), q: g('q'), limit: MAX }); return csv(['Reference', 'Service', 'Letter type', 'Subject', 'From', 'Current step', 'Action by', 'Paper held by', 'Due', 'Status', 'Timeliness'], r.rows.map(x => [x.reference, x.service_key, type(x.letter_type_key), x.subject, x.origin_name, x.step_name, x.people ?? 'Unassigned', x.moving ? `In transit on ${x.transit_ref}` : x.holder, x.due, x.status, timelinessLabel(x)])); }
      if (kind === 'tasks') { const st = g('state'), ind = g('ind'), r = await Q.tasks(ctx, at, { who, service: g('ts'), type: g('type'), state: st === 'open' || st === 'done' ? st : 'all', ind: ['overdue', 'due_soon', 'returned', 'unassigned'].includes(ind ?? '') ? ind as 'overdue' : undefined, q: g('q'), limit: MAX }); return csv(['Task', 'Case', 'Service', 'Subject', 'Assigned to', 'Due', 'Status', 'Timeliness'], r.rows.map(x => [x.title, x.reference, x.service_key, x.subject, x.names ?? 'Unassigned', x.due_on, x.status, timelinessLabel(x)])); }
      if (kind === 'letters') { const today = manilaDate(at), y = Number(g('year') ?? today.slice(0, 4)), mo = Number(g('month') ?? today.slice(5, 7)), m = g('measure'), pd = g('period'); if (!(y > 2000 && y < 2200 && mo >= 1 && mo <= 12)) throw notFound(); const r = await Q.letterList(ctx, at, { year: y, month: mo, service: g('s'), type: g('type'), measure: m === 'signed' || m === 'released' ? m : 'created', period: pd === 'month' || pd === 'year' ? pd : 'all', limit: MAX }); return csv(['Case', 'Letter', 'Subject', 'Author', 'Created', 'Signed', 'Released', 'Cancelled'], r.map(x => [x.reference, x.title, x.subject, x.author, d(x.created), x.signed ? manilaDate(x.signed) : '', d(x.released), x.cancelled ? 'Yes' : ''])); }
      throw notFound();
    });
    return new Response(text, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="tala-${kind}-${manilaDate(now)}.csv"`, 'Cache-Control': 'private, no-store' } });
  } catch (e) { return fail(e); }
}
