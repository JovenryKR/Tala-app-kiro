import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin, signedIn } from '../../../web/http.ts';
import { asUser } from '../../../server/db.ts';
import { lockCase, need } from '../../../server/engine.ts';
import { DRAFTERS, Draft, buildContent, checkDraft } from '../../../server/commands/letters.ts';
import { layout } from '../../../server/letter.ts';
import { invalid } from '../../../lib/errors.ts';
/** Shows the pages exactly as they would print, without saving anything. */
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const actor = await signedIn(req), p = Draft.safeParse(await req.json().catch(() => null));
    if (!p.success) throw invalid(p.error.issues[0].message);
    let out: unknown;
    await asUser(actor, new Date(), async ctx => { const m = await lockCase(ctx, p.data.caseId); need(ctx, m, DRAFTERS); await checkDraft(ctx, p.data); out = layout(await buildContent(ctx, m, p.data.letterType, p.data.subject, p.data.recipients), p.data.body || ' ', p.data.paper); throw new Done(); }).catch(e => { if (!(e instanceof Done)) throw e; });
    return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return fail(e); }
}
class Done extends Error {} // ends the transaction without keeping the case lock's revision change
