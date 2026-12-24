'use client';
export default function Failed({ reset }: { reset: () => void }) {
  return (
    <main className="login">
      <div className="stack">
        <div className="brand"><b>TALA</b><span>Legal Services Monitoring Dashboard</span></div>
        <div className="panel stack">
          <h1 style={{ fontSize: 22 }}>This page could not be shown</h1>
          <p>Your saved records are safe. Try again, or go back to the dashboard.</p>
          <div className="row">
            <button type="button" className="btn pri" onClick={reset}>Try again</button>
            <a className="btn quiet" href="/">Dashboard</a>
          </div>
        </div>
      </div>
    </main>
  );
}
