import React from 'react';

interface HeaderProps {
  user: {
    fullName: string;
    office: string;
    roles: string[];
  };
  asOfDate: Date;
  onLogout: () => void;
}

/**
 * Legacy-compatible Header component upgraded to TUGON semantic tokens.
 */
export default function Header({ user, asOfDate, onLogout }: HeaderProps): JSX.Element {
  return (
    <header
      className="bg-surface border-b border-line sticky top-0 z-40"
      role="banner"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-md bg-accent text-accent-ink font-bold flex items-center justify-center">
            T
          </span>
          <div>
            <h1 className="text-base font-semibold text-ink leading-none">TUGON</h1>
            <p className="text-2xs text-ink-muted mt-0.5">
              Legal Services Monitoring Dashboard
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="as-of-date" className="sr-only">
            View cases as of date
          </label>
          <input
            id="as-of-date"
            type="date"
            defaultValue={asOfDate.toISOString().split('T')[0]}
            className="h-9 px-2.5 rounded-control border border-line bg-subtle/40 text-xs text-ink tabular-nums"
          />
          <div className="text-xs text-ink-secondary px-2">
            <span className="font-medium text-ink">{user.fullName}</span> · {user.roles.join(', ')}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="h-9 px-3 rounded-control bg-accent text-accent-ink text-xs font-medium hover:bg-accent-hover transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
