'use client';

import React from 'react';
import { CaseItem } from '@/lib/types';
import { PH_HOLIDAYS_2026 } from '@/lib/mockData';
import { TimelinessBadge } from '../ui/Badge';
import { CalendarIcon } from '../ui/Icons';

/**
 * Deadline & Philippine 2026 Holiday Calendar view (Release Control 5).
 */
export function CalendarView({
  cases,
  onOpenCase,
}: {
  cases: CaseItem[];
  onOpenCase: (caseId: string) => void;
}) {
  const sorted = [...cases]
    .filter((c) => c.status !== 'archived')
    .sort((a, b) => new Date(a.dueDateTarget).getTime() - new Date(b.dueDateTarget).getTime());

  const groups = new Map<string, CaseItem[]>();
  for (const c of sorted) {
    const dayKey = new Date(c.dueDateTarget).toISOString().slice(0, 10);
    const list = groups.get(dayKey) || [];
    list.push(c);
    groups.set(dayKey, list);
  }

  const upcomingHolidays = Object.entries(PH_HOLIDAYS_2026).filter(
    ([date]) => date >= '2026-12-01'
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 bg-surface border border-line rounded-card shadow-subtle overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-ink-muted" />
          <h2 className="text-xs font-semibold text-ink">Deadline schedule</h2>
        </div>
        <div className="divide-y divide-line">
          {Array.from(groups.entries()).map(([dayKey, items]) => (
            <div key={dayKey} className="p-4 flex flex-col sm:flex-row gap-3">
              <div className="sm:w-32 shrink-0">
                <div className="text-xs font-semibold text-ink tabular-nums">
                  {new Date(`${dayKey}T00:00:00`).toLocaleDateString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </div>
                {PH_HOLIDAYS_2026[dayKey] && (
                  <div className="text-2xs text-status-amber mt-0.5">
                    Holiday: {PH_HOLIDAYS_2026[dayKey]}
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                {items.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCase(c.id)}
                    className="w-full text-left flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-control border border-line hover:bg-subtle/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-2xs font-semibold text-accent mr-2 tabular-nums">
                        {c.reference}
                      </span>
                      <span className="text-xs text-ink">{c.subject}</span>
                    </div>
                    <TimelinessBadge timeliness={c.timeliness} compact />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-card shadow-subtle p-4 space-y-3 h-fit">
        <h2 className="text-xs font-semibold text-ink">PH Holiday Calendar (Excluded Days)</h2>
        <p className="text-2xs text-ink-muted leading-relaxed">
          Working-day deadlines exclude these official non-working holidays per Decision D02.
        </p>
        <ul className="divide-y divide-line border border-line rounded-control">
          {upcomingHolidays.map(([date, name]) => (
            <li key={date} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span className="text-ink">{name}</span>
              <span className="font-mono text-2xs text-ink-muted tabular-nums">{date}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
