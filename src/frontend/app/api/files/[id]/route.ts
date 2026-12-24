import { type NextRequest } from 'next/server';
import { fail, signedIn } from '../../../../web/http.ts';
import { isId } from '../../../../web/session.ts';
import { asUser } from '../../../../server/db.ts';
import { assertVisible } from '../../../../server/scope.ts';
import { loadCase } from '../../../../server/model.ts';
import { canReadFile } from '../../../../server/access.ts';
import { store } from '../../../../server/files.ts';
import { notFound } from '../../../../lib/errors.ts';
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await signedIn(req), { id } = await params;
    const f = await asUser(actor, new Date(), async ctx => {
      const f = isId.test(id) ? await ctx.one('select * from files where id=$1', [id]) : undefined;
      if (!f) throw notFound();
      await assertVisible(ctx, f.case_id);
      if (!canReadFile(ctx, await loadCase(ctx, f.case_id), f)) throw notFound();
      return f;
    });
    const inline = f.purpose === 'letter_pdf' && !req.nextUrl.searchParams.has('download');
    return new Response(new Uint8Array(await store.get(f.sha256)), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; object-src 'self'" } });
  } catch (e) { return fail(e); }
}
