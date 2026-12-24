import { redirect } from 'next/navigation';
import { currentActor } from '../../web/session.ts';
import { LoginForm } from '../../components/Small.tsx';
import { asSystem } from '../../server/db.ts';
import demo from '../../../seed/demo-accounts.json' with { type: 'json' };
export const metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';
export default async function Login() {
  if (await currentActor()) redirect('/');
  const on = process.env.TUGON_DEMO === '1';
  const titles: Record<string, string> = { manager: 'Manager', adminhead: 'Admin Head', counsel: 'Legal Counsel', researcher: 'Legal Researcher', assistant: 'Legal Assistant', records: 'Records Officer', liaison: 'Liaison Officer', focal: 'Office focal, Human Resources', hospital: 'Hospital focal, Isla Verde', receiver: 'Receiving officer, Admin Office', plo: 'Receiving officer, PLO', hrreceiver: 'Receiving officer, Human Resources', sysadmin: 'Technical administrator' };
  const open = on ? await asSystem(new Date(), async tx => tx.cfg.signInOffices) : null;
  return <main className="login"><div className="stack">
    <div className="brand"><h1 style={{ fontSize: 48 }}>TALA</h1><span>Legal Services Monitoring Dashboard</span></div>
    <div className="panel stack"><LoginForm people={on ? demo.accounts.filter(a => !open || open.includes(a.office)).map(a => ({ username: a.username, role: titles[a.username] ?? a.username })) : []} />{on && <p className="sm mut">Demo with invented people and cases. The demo password is in the file seed/demo-accounts.json.</p>}</div>
  </div></main>;
}
