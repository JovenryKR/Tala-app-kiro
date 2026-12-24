import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin } from '../../../web/http.ts';
import { COOKIE } from '../../../web/session.ts';
import { signIn } from '../../../server/identity.ts';
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const b = await req.json().catch(() => ({})), s = await signIn(String(b.username ?? ''), String(b.password ?? '').slice(0, 200)), r = NextResponse.json({ ok: true });
    r.cookies.set(COOKIE, s.token, { httpOnly: true, sameSite: 'lax', secure: process.env.TUGON_HTTPS === '1', path: '/', expires: s.expires });
    return r;
  } catch (e) { return fail(e); }
}
