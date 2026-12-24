import Link from 'next/link';
import type { Ctx } from '../server/db.ts';
import * as Q from '../server/queries.ts';
import { SUBMITTERS, hasRole, roles } from '../server/identity.ts';
import { ROLES, type Role } from '../server/schema.ts';
import { longDate, manilaDate } from '../lib/time.ts';
import type { Params } from '../web/session.ts';
import { Icon } from './icons.tsx';
import { AsOf, Notice, SignOut } from './Small.tsx';
import { WaitingReceipts } from './ReceiveForm.tsx';
import { Preferences } from './Preferences.tsx';
import { CommandMenu } from './CommandMenu.tsx';

const WORKSPACES: Record<Role, string> = {
  manager: 'Executive Oversight',
  admin_head: 'Operational Supervision',
  counsel: 'Legal Operations',
  researcher: 'Legal Operations',
  records: 'Records & Registry',
  liaison: 'Liaison & Custody',
  requester: 'Service Portal',
  receiver: 'Receiving Office',
  tech_admin: 'System Administration',
};

export async function shellData(ctx: Ctx) {
  const a = ctx.actor, staff = Q.isStaffActor(ctx), any = hasRole(a, ROLES), myRoles = roles(a);
  const links = [
    ['/', 'Dashboard', any],
    ['/intake', 'Intake', hasRole(a, SUBMITTERS)],
    ['/receive', 'Paper hand-offs', hasRole(a, ROLES.filter(r => r !== 'tech_admin'))],
    ['/letters', 'Letter totals', staff],
    ['/reports', 'Reports', staff],
    ['/inbox', 'Notifications', true],
    ['/settings', 'Settings', hasRole(a, ['tech_admin'])],
  ].filter(l => l[2]) as [string, string, boolean][];
  const primaryRole = myRoles[0];
  return {
    id: a.id,
    name: a.name,
    roles: myRoles,
    workspace: primaryRole ? WORKSPACES[primaryRole] : 'Workspace',
    titles: a.appts.map(x => `${x.title}, ${x.officeName}${x.kind === 'alternate' ? ' (alternate)' : ''}`),
    links,
    unread: await Q.unread(ctx),
    today: manilaDate(ctx.now),
  };
}
export type ShellData = Awaited<ReturnType<typeof shellData>>;

export function Shell({
  d,
  path,
  params = {},
  asOf,
  crumbs,
  children,
}: {
  d: ShellData;
  path: string;
  params?: Params;
  asOf?: string;
  crumbs?: { label: string; href?: string }[];
  children: React.ReactNode;
}) {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><img className="art" src="/header-building.svg" alt="" />
      <div className="wrap"><Link href="/" className="brand"><b>TALA</b><span>Legal Services Monitoring Dashboard</span></Link>
        <div className="row">
          <CommandMenu links={d.links} userId={d.id} workspace={d.workspace} />
          {asOf !== undefined && <div className="pill"><Icon name="calendar" size={20} /><span>As of</span><AsOf value={asOf} today={d.today} params={params} path={path} /></div>}
          <details className="menu">
            <summary className="pill"><Icon name="user" size={22} /><span>{d.name}</span><Icon name="down" size={16} /></summary>
            <div className="stack">
              <div>
                <strong>{d.name}</strong>
                {d.titles.length ? d.titles.map(t => <p key={t} className="sm mut">{t}</p>) : <p className="sm mut">No current appointment</p>}
              </div>
              <Preferences />
              <SignOut />
            </div>
          </details>
        </div></div>
    </header>
    <nav className="links" aria-label="Main"><ul className="wrap">{d.links.map(([h, t]) => <li key={h}><Link href={h} aria-current={h === path ? 'page' : undefined}>{t}{h === '/inbox' && d.unread > 0 && <span className="badge">{d.unread}<span className="sr"> unread</span></span>}</Link></li>)}</ul></nav>
    <main id="main" className="wrap">
      {crumbs && crumbs.length > 0 && (
        <nav className="crumbs noprint" aria-label="Breadcrumb">
          <ol>
            {crumbs.map((c, i) => (
              <li key={i} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
                {c.href && i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <WaitingReceipts user={d.id} />
      {asOf && asOf < d.today && <p className="msg warn" role="status">You are looking at the position at the end of {longDate(asOf)}. Actions are available only for today.</p>}
      {children}
    </main>
    <Notice />
  </>;
}
