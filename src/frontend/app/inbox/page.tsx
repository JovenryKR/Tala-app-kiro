import Link from 'next/link';
import * as Q from '../../server/queries.ts';
import { stamp } from '../../lib/time.ts';
import { NOTICE } from '../../web/words.ts';
import { clean, reading } from '../../web/session.ts';
import { Shell, shellData } from '../../components/Shell.tsx';
import { ActionForm } from '../../components/ActionForm.tsx';

export const metadata = { title: 'Notifications' };
const DEADLINE_KINDS = new Set(['due_soon', 'overdue', 'escalated']);

export default async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = clean(await searchParams);
  const filter = p.filter === 'unread' || p.filter === 'deadlines' ? p.filter : 'all';
  const v = await reading(async ctx => ({ shell: await shellData(ctx), rows: await Q.inbox(ctx) }));
  const unreadRows = v.rows.filter(r => !r.read_at);
  const deadlineRows = v.rows.filter(r => DEADLINE_KINDS.has(r.kind));
  const fresh = unreadRows.map(r => r.id);
  const shown = filter === 'unread' ? unreadRows : filter === 'deadlines' ? deadlineRows : v.rows;

  return <Shell d={v.shell} path="/inbox">
    <div className="row">
      <h1 className="grow" style={{ fontSize: 26 }}>Notifications</h1>
      {fresh.length > 0 && <ActionForm command="notification.read" label="Mark all as read" fixed={{ ids: fresh }} />}
    </div>
    <nav className="chips" aria-label="Filter notifications">
      <Link href="/inbox" aria-current={filter === 'all' ? 'true' : undefined}>All <span className="num">{v.rows.length}</span></Link>
      <Link href="/inbox?filter=unread" aria-current={filter === 'unread' ? 'true' : undefined}>Unread <span className="num">{unreadRows.length}</span></Link>
      <Link href="/inbox?filter=deadlines" aria-current={filter === 'deadlines' ? 'true' : undefined}>Deadlines &amp; escalations <span className="num">{deadlineRows.length}</span></Link>
    </nav>
    <ul className="list">
      {shown.map(n => (
        <li key={n.id} style={{ padding: '12px 16px' }}>
          <Link href={`/case/${n.case_id}`}><strong>{NOTICE[n.kind] ?? n.kind}</strong></Link>
          {!n.read_at && <> <span className="tag">New</span></>}
          <p>{n.title ? `${n.title}. ` : ''}{n.reference}, {n.subject}</p>
          <small className="mut">{stamp(n.at)}</small>
        </li>
      ))}
      {!shown.length && <li className="empty">{filter === 'all' ? 'No notifications yet.' : filter === 'unread' ? 'You are all caught up. No unread notifications.' : 'No deadline warnings or escalations.'}</li>}
    </ul>
  </Shell>;
}
