import Link from 'next/link';
import { notFound } from 'next/navigation';
import * as Q from '../../../server/queries.ts';
import { assertVisible } from '../../../server/scope.ts';
import { AppError } from '../../../lib/errors.ts';
import { isDate } from '../../../lib/time.ts';
import { clean, reading } from '../../../web/session.ts';
import { Shell, shellData } from '../../../components/Shell.tsx';
import { CaseRecord, loadRecord } from '../../../components/CaseRecord.tsx';
export const metadata = { title: 'Case' };
export default async function Case({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params, p = clean(await searchParams);
  const v = await reading(async ctx => { const { at, date } = Q.moment(ctx.now, isDate(p.asof) ? p.asof : undefined); await assertVisible(ctx, id); const d = await loadRecord(ctx, id, at); return { shell: await shellData(ctx), d, date, service: ctx.cfg.get('service', d.m.c.service_key).name }; }).catch(e => { if (e instanceof AppError && e.status === 404) notFound(); throw e; });
  return <Shell d={v.shell} path={`/case/${id}`} params={p} asOf={v.date} crumbs={[{ label: 'Dashboard', href: '/' }, { label: v.service, href: `/?s=${v.d.m.c.service_key}` }, { label: v.d.m.c.reference as string }]}><div className="row"><h1 className="grow" style={{ fontSize: 26 }}>{v.d.m.c.subject}</h1><Link className="btn quiet" href={`/?s=${v.d.m.c.service_key}`}>All {v.service}</Link></div><h2 className="sr">Case record</h2><CaseRecord d={v.d} standalone /></Shell>;
}
