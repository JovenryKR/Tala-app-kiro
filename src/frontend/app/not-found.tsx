import Link from 'next/link';
export const metadata = { title: 'Not found' };
export default function NotFound() {
  return (
    <main className="login">
      <div className="stack">
        <div className="brand"><b>TALA</b><span>Legal Services Monitoring Dashboard</span></div>
        <div className="panel stack">
          <h1 style={{ fontSize: 22 }}>Page not found</h1>
          <p>This page does not exist, or you do not have access to it.</p>
          <div>
            <Link className="btn pri" href="/">Go to the dashboard</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
