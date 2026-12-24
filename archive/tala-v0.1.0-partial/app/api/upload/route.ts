import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin, signedIn } from '../../../web/http.ts';
import { asUser } from '../../../server/db.ts';
import { emit, lockCase } from '../../../server/engine.ts';
import { MAX_FILE, inspect, store } from '../../../server/files.ts';
import { canUpload } from '../../../server/access.ts';
import { forbidden, invalid, notFound } from '../../../lib/errors.ts';
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const actor = await signedIn(req);
    if (Number(req.headers.get('content-length') ?? 0) > MAX_FILE + 100_000) throw invalid('The file is larger than 20 MB.');
    const form = await req.formData().catch(() => { throw invalid('Choose a file.'); }), file = form.get('file'), caseId = String(form.get('caseId') ?? ''), replaces = String(form.get('replaces') ?? '');
    if (!(file instanceof File)) throw invalid('Choose a file.');
    const id = await asUser(actor, new Date(), async ctx => {
      const m = await lockCase(ctx, caseId);
      if (!canUpload(ctx, m)) throw forbidden('Only people working on this case can add files.');
      const data = Buffer.from(await file.arrayBuffer()), f = inspect(file.name, data);
      const old = replaces ? await ctx.one(`select group_id from files where id=$1 and case_id=$2 and purpose='attachment'`, [replaces, m.c.id]) : undefined;
      if (replaces && !old) throw notFound();
      const n = old ? (await ctx.one('select max(version) n from files where group_id=$1', [old.group_id]))!.n + 1 : 1, sha = await store.put(data);
      const r = await ctx.one(`insert into files(case_id,group_id,version,name,mime,size,sha256,purpose,created_at,created_by) values($1,coalesce($2,gen_random_uuid()),$3,$4,$5,$6,$7,'attachment',$8,$9) returning id`, [m.c.id, old?.group_id ?? null, n, f.name, f.mime, data.length, sha, ctx.now, actor.id]);
      await emit(ctx, 'file.added', { caseId: m.c.id }, { name: f.name, version: n });
      return r!.id;
    });
    return NextResponse.json({ fileId: id });
  } catch (e) { return fail(e); }
}
