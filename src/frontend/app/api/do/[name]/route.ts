import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin, signedIn } from '../../../../web/http.ts';
import { run } from '../../../../server/run.ts';
export async function POST(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    sameOrigin(req);
    const actor = await signedIn(req), result = await run(actor, (await params).name, await req.json().catch(() => null), req.headers.get('idempotency-key') ?? '');
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return fail(e); }
}
