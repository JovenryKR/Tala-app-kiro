import React from 'react';
import { HelpCircleIcon } from './Icons';

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-surface border border-line rounded-card shadow-subtle ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 border-b border-line ${className}`}
    >
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export interface StatTileProps {
  label: string;
  value: string | number;
  helper?: string;
  definition?: string;
  scope?: string;
  tone?: 'default' | 'overdue' | 'duesoon' | 'ontime' | 'accent';
  onClick?: () => void;
}

const TONE_VALUE_CLASS: Record<NonNullable<StatTileProps['tone']>, string> = {
  default: 'text-ink',
  overdue: 'text-status-red',
  duesoon: 'text-status-amber',
  ontime: 'text-status-green',
  accent: 'text-accent',
};

export function StatTile({
  label,
  value,
  helper,
  definition,
  scope,
  tone = 'default',
  onClick,
}: StatTileProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-ink-muted">{label}</span>
        {definition && (
          <span
            className="text-ink-muted hover:text-ink shrink-0"
            title={`${definition}${scope ? ` • Scope: ${scope}` : ''}`}
            aria-label={`Metric definition: ${definition}`}
          >
            <HelpCircleIcon className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${TONE_VALUE_CLASS[tone]}`}>
        {value}
      </div>
      {(helper || scope) && (
        <div className="mt-1.5 flex items-center justify-between gap-2 text-2xs text-ink-muted">
          <span>{helper}</span>
          {scope && <span className="truncate">{scope}</span>}
        </div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left bg-surface border border-line rounded-card p-4 shadow-subtle hover:border-line-strong hover:bg-subtle/40 transition-colors"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="bg-surface border border-line rounded-card p-4 shadow-subtle">
      {content}
    </div>
  );
}
