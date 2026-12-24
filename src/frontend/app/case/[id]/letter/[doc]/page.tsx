import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppError, notFound as missing } from '../../../../../lib/errors.ts';
import { assertVisible } from '../../../../../server/scope.ts';
import { loadCase, stepOf } from '../../../../../server/model.ts';
import { canReadVersion } from '../../../../../server/access.ts';
import { DRAFTERS, letterChoices, released } from '../../../../../server/commands/letters.ts';
import { hasRole } from '../../../../../server/identity.ts';
import { layout } from '../../../../../server/letter.ts';
import { stamp } from '../../../../../lib/time.ts';
import { clean, href, reading } from '../../../../../web/session.ts';
import { Shell, shellData } from '../../../../../components/Shell.tsx';
import { Sheets } from '../../../../../components/Sheets.tsx';
import { Composer } from '../../../../../components/Composer.tsx';
export const metadata = { title: 'Letter' };
export default async function LetterPage({ params, searchParams }: { params: Promise<{ id: string; doc: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id, doc } = await params, p = clean(await searchParams);
  const v = await reading(async ctx => {
    await assertVisible(ctx, id);
    const m = await loadCase(ctx, id), l = doc === 'new' ? undefined : m.letters.find(x => x.id === doc), drafter = m.status === 'open' && hasRole(ctx.actor, DRAFTERS, m.c.service_key);
    if (doc === 'new' ? !drafter : !l) throw missing();
    const readable = l ? l.versions.filter(x => canReadVersion(ctx, m, l, x.id)) : [];
    if (l && !readable.length) throw missing();
    const shown = p.v ? readable.find(x => x.id === p.v) : readable.at(-1);
    if (l && !shown) throw missing();
    const cur = m.current && stepOf(m, m.current.step_key), task = m.tasks.find(t => t.step_instance_id === m.current?.id), submit = cur?.kind === 'draft' && drafter && (!task?.people.length || task.people.some((x: any) => x.id === ctx.actor.id)) ? { stepId: m.current!.id as string, outcome: cur.outcomes.find(o => o.kind === 'advance')!.key } : null;
    const choices = letterChoices(ctx, m).sort((a, b) => Number(b.key === m.c.letter_type_key) - Number(a.key === m.c.letter_type_key)).map(c => ({ value: c.key, label: c.payload.name })), offices = (await ctx.q('select id, name, kind from offices where active order by name')).map(o => ({ value: o.id as string, label: o.name as string }));
    const edit = !p.v && drafter && !(l && (l.cancelled_at || released(m, l)));
    return { shell: await shellData(ctx), m, l, readable, shown, edit, submit, choices, offices, sheets: shown && !edit ? layout(shown.content, shown.body, shown.paper) : null, origin: { officeId: m.c.origin_office_id as string | null, name: m.c.origin_name as string } };
  }).catch(e => { if (e instanceof AppError && e.status === 404) notFound(); throw e; });
  const { l, shown, m } = v;
  return <Shell d={v.shell} path={`/case/${id}`} crumbs={[{ label: 'Dashboard', href: '/' }, { label: m.c.reference as string, href: `/case/${id}` }, { label: l ? l.title : 'New letter' }]}>
    <div className="row"><h1 className="grow" style={{ fontSize: 26 }}>{l ? l.title : 'New letter'} for {m.c.reference}</h1><Link className="btn quiet" href={href(`/case/${id}`, { asof: p.asof })}>Back to the case</Link></div>
    {p.asof && <p className="msg warn" role="status">You came from a past date. This is the version that was current then.</p>}
    {l?.returned && v.edit && <p className="msg warn">Returned: {l.returned.note}</p>}
    {l?.cleared && v.edit && <p className="msg warn">Version {l.current.version} is cleared. If you save a change, the new version needs fresh clearance and the case goes back to drafting.</p>}
    {l && <nav className="chips" aria-label="Versions">{v.readable.map(x => <Link key={x.id} href={`/case/${id}/letter/${l.id}?v=${x.id}`} aria-current={(p.v ? shown!.id === x.id : false) ? 'true' : undefined}>Version {x.version}{x.signature ? ', signed' : x.clearances.some((k: any) => k.result === 'cleared') ? ', cleared' : x.clearances.length ? ', returned' : ''}</Link>)}{p.v && <Link href={`/case/${id}/letter/${l.id}`}>Current version</Link>}</nav>}
    {v.edit ? <Composer caseId={id} letterId={l?.id ?? null} version={l?.current.version ?? 0} choices={l ? [{ value: l.letter_type_key, label: l.title }] : v.choices} offices={v.offices} submit={v.submit} start={{ letterType: l?.letter_type_key ?? v.choices[0]?.value ?? '', body: l?.current.body ?? '', paper: l?.current.paper ?? 'A4', subject: l?.current.content.subject ?? m.c.subject, recipients: l?.current.content.recipients ?? [{ officeId: v.origin.officeId ?? '', name: v.origin.name }] }} />
      : <><p>Version {shown!.version}, written by {shown!.author}, {stamp(shown!.created_at)}. {shown!.clearances.map((k: any) => `${k.result === 'cleared' ? 'Cleared' : 'Returned'} by ${k.by_name}, ${stamp(k.at)}.`).join(' ')}</p>{l!.render && shown!.id === l!.current.id && <p><a className="btn pri" href={`/api/files/${l!.render.file_id}`} target="_blank" rel="noreferrer">Print the approved PDF</a></p>}<Sheets layout={v.sheets!} /></>}
  </Shell>;
}
