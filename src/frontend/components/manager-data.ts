import type { Ctx, Row } from '../server/db.ts';
import * as Q from '../server/queries.ts';
import { loadCase, stepChecks } from '../server/model.ts';
import { SUPERVISORS, assigner, holders } from '../server/identity.ts';
import { manilaDate } from '../lib/time.ts';

/** What the person who leads the work needs first: decisions, risks, paper outside, and people. */
export async function managerData(ctx: Ctx, at: Date, past: boolean, service?: string) {
  const from = manilaDate(at).slice(0, 7) + '-01';
  const mine = await Q.tasks(ctx, at, { who: 'me', state: 'open', service, limit: 8 }), kinds = new Map((await ctx.q('select t.id, s.kind from tasks t join step_instances s on s.id=t.step_instance_id where t.id=any($1)', [mine.rows.map(r => r.id)])).map(r => [r.id, r.kind as string]));
  const reg = await Q.register(ctx, at, { service, limit: 6 }), risk: Row[] = [];
  for (const r of reg.rows.filter(x => x.overdue || x.due_soon)) {
    const m = await loadCase(ctx, r.id, at), task = m.current && m.tasks.find(t => t.step_instance_id === m.current!.id), need = stepChecks(ctx, m).find(c => !c.ok);
    const why = m.hold ? `On hold: ${m.hold.reason}` : task?.people.length === 0 ? 'No one is assigned' : need ? `Still needed: ${need.label}` : `Waiting to finish "${r.step_name ?? 'Closing'}"`;
    const can = !past && m.status === 'open' && task?.status === 'open' && assigner(ctx.actor, m.c.restricted ? [...SUPERVISORS, 'counsel'] : SUPERVISORS, m.c.service_key);
    risk.push({ ...r, why, task: can ? { id: task!.id, people: task!.people.map((p: Row) => p.id), eligible: (await holders(ctx, task!.roles, m.c.service_key, m.c.id, m.c.restricted)).map(h => ({ value: h.id, label: `${h.display_name}, ${ctx.cfg.get('position', h.position_key).title}` })) } : null });
  }
  return { service, mine, kinds, risk, atRisk: reg.totals.overdue + reg.totals.due_soon, steps: Object.values(reg.steps).filter(s => s.open).sort((a, b) => b.overdue - a.overdue || b.open - a.open).slice(0, 4), paper: await Q.outside(ctx, at, service), load: await Q.workload(ctx, at, { service }), month: await Q.report(ctx, at, { service, from, to: manilaDate(at) }) };
}
