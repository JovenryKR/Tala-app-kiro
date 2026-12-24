// The one action open to people without an account: confirm or send back the package whose slip they hold.
import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin } from '../../../../web/http.ts';
import { COOKIE } from '../../../../web/session.ts';
import { asVisitor } from '../../../../server/db.ts';
import { actorFromToken } from '../../../../server/identity.ts';
import { QrInput, qrAct } from '../../../../server/commands/logistics.ts';
import { forbidden, invalid } from '../../../../lib/errors.ts';
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    sameOrigin(req);
    if (await actorFromToken(req.cookies.get(COOKIE)?.value)) throw forbidden('You are signed in to TALA. The receiving office confirms with its own phone.');
    const p = QrInput.safeParse(await req.json().catch(() => null));
    if (!p.success) { const i = p.error.issues[0]; throw invalid(/^(Invalid|Too|Unrec)/.test(i.message) ? 'Check the form. Something is missing or too long.' : i.message); }
    const token = (await params).token, result = await asVisitor(new Date(), ctx => qrAct(ctx, token, p.data));
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return fail(e); }
}
