import React from 'react';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  LockIcon,
} from './Icons';

export type TimelinessState = 'overdue' | 'due-soon' | 'on-time';
export type CaseStatusState = 'open' | 'escalated' | 'closed' | 'archived';
export type PriorityLevel = 'urgent' | 'high' | 'normal' | 'low';

export function TimelinessBadge({
  timeliness,
  compact = false,
}: {
  timeliness: TimelinessState;
  compact?: boolean;
}) {
  const config: Record<
    TimelinessState,
    { label: string; classes: string; icon: React.ReactNode }
  > = {
    overdue: {
      label: 'Overdue',
      classes: 'bg-status-red-bg text-status-red border-status-red-border',
      icon: <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />,
    },
    'due-soon': {
      label: 'Due soon',
      classes: 'bg-status-amber-bg text-status-amber border-status-amber-border',
      icon: <ClockIcon className="w-3.5 h-3.5 shrink-0" />,
    },
    'on-time': {
      label: 'On time',
      classes: 'bg-status-green-bg text-status-green border-status-green-border',
      icon: <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const c = config[timeliness];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-0.5 text-xs'
      } ${c.classes}`}
    >
      {c.icon}
      <span>{c.label}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: CaseStatusState }) {
  const map: Record<CaseStatusState, { label: string; classes: string }> = {
    open: {
      label: 'Open',
      classes: 'bg-status-info-bg text-status-info border-status-info-border',
    },
    escalated: {
      label: 'Escalated',
      classes: 'bg-status-red-bg text-status-red border-status-red-border',
    },
    closed: {
      label: 'Closed',
      classes: 'bg-status-green-bg text-status-green border-status-green-border',
    },
    archived: {
      label: 'Archived',
      classes: 'bg-subtle text-ink-muted border-line',
    },
  };

  const item = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${item.classes}`}
    >
      {item.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const map: Record<PriorityLevel, { label: string; classes: string }> = {
    urgent: {
      label: 'Urgent',
      classes: 'bg-status-red-bg text-status-red border-status-red-border',
    },
    high: {
      label: 'High',
      classes: 'bg-status-amber-bg text-status-amber border-status-amber-border',
    },
    normal: {
      label: 'Normal',
      classes: 'bg-subtle text-ink-secondary border-line',
    },
    low: {
      label: 'Low',
      classes: 'bg-surface text-ink-muted border-line',
    },
  };

  const item = map[priority];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-2xs font-medium whitespace-nowrap ${item.classes}`}
    >
      {item.label}
    </span>
  );
}

export function RestrictedBadge({ label = 'Restricted (W6)' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-status-restricted-border bg-status-restricted-bg px-2 py-0.5 text-2xs font-medium text-status-restricted whitespace-nowrap">
      <LockIcon className="w-3 h-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function RoleBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-accent-border bg-accent-soft px-2 py-0.5 text-2xs font-medium text-accent whitespace-nowrap">
      {label}
    </span>
  );
}
