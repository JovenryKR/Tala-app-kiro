import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin } from '../../../web/http.ts';
import { COOKIE } from '../../../web/session.ts';
import { signOut } from '../../../server/identity.ts';
export async function POST(req: NextRequest) {
  try { sameOrigin(req); const t = req.cookies.get(COOKIE)?.value; if (t) await signOut(t); const r = NextResponse.json({ ok: true }); r.cookies.delete(COOKIE); return r; } catch (e) { return fail(e); }
}
