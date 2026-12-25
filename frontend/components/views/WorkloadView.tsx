'use client';

import React from 'react';
import { CaseItem } from '@/lib/types';

/**
 * Team Workload Distribution View
 * Highlights imbalance and overdue concentration without leaking restricted items.
 */
export function WorkloadView({
  cases,
  onSelectAssignee,
}: {
  cases: CaseItem[];
  onSelectAssignee?: (assigneeName: string) => void;
}) {
  const buckets = new Map<
    string,
    { name: string; open: number; overdue: number; dueSoon: number; onTime: number }
  >();

  for (const c of cases) {
    if (c.status === 'closed' || c.status === 'archived') continue;
    const entry = buckets.get(c.assigneeName) || {
      name: c.assigneeName,
      open: 0,
      overdue: 0,
      dueSoon: 0,
      onTime: 0,
    };
    entry.open += 1;
    if (c.timeliness === 'overdue') entry.overdue += 1;
    else if (c.timeliness === 'due-soon') entry.dueSoon += 1;
    else entry.onTime += 1;
    buckets.set(c.assigneeName, entry);
  }

  const rows = Array.from(buckets.values()).sort((a, b) => b.open - a.open);
  const maxOpen = Math.max(...rows.map((r) => r.open), 1);

  return (
    <section className="bg-surface border border-line rounded-card shadow-subtle overflow-hidden">
      <div className="px-4 py-3 border-b border-line flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold text-ink">Personnel workload balance</h2>
          <p className="text-2xs text-ink-muted">
            Active open matters assigned to each staff member (permission-filtered).
          </p>
        </div>
        <div className="flex items-center gap-3 text-2xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-status-red" /> Overdue
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-status-amber" /> Due soon
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-status-green" /> On time
          </span>
        </div>
      </div>

      <div className="divide-y divide-line">
        {rows.map((r) => {
          const overduePct = (r.overdue / maxOpen) * 100;
          const dueSoonPct = (r.dueSoon / maxOpen) * 100;
          const onTimePct = (r.onTime / maxOpen) * 100;
          return (
            <button
              key={r.name}
              type="button"
              onClick={() => onSelectAssignee?.(r.name)}
              className="w-full text-left px-4 py-3 hover:bg-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="sm:w-48 shrink-0">
                <div className="text-xs font-semibold text-ink">{r.name}</div>
                <div className="text-2xs text-ink-muted tabular-nums">
                  {r.open} open · {r.overdue} overdue
                </div>
              </div>
              <div className="flex-1 h-4 bg-subtle rounded-full overflow-hidden flex">
                {overduePct > 0 && (
                  <div
                    className="h-full bg-status-red"
                    style={{ width: `${overduePct}%` }}
                    title={`${r.overdue} overdue`}
                  />
                )}
                {dueSoonPct > 0 && (
                  <div
                    className="h-full bg-status-amber"
                    style={{ width: `${dueSoonPct}%` }}
                    title={`${r.dueSoon} due soon`}
                  />
                )}
                {onTimePct > 0 && (
                  <div
                    className="h-full bg-status-green"
                    style={{ width: `${onTimePct}%` }}
                    title={`${r.onTime} on time`}
                  />
                )}
              </div>
              <span className="text-xs font-semibold text-ink tabular-nums sm:w-10 sm:text-right">
                {r.open}
              </span>
            </button>
          );
        })}
        {rows.length === 0 && (
          <div className="p-8 text-center text-xs text-ink-muted">
            No active open assignments match the current filter.
          </div>
        )}
      </div>
    </section>
  );
}
