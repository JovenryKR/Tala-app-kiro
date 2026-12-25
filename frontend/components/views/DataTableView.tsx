'use client';

import React from 'react';
import { CaseItem } from '@/lib/types';
import { StatusBadge, TimelinessBadge, PriorityBadge, RestrictedBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { ChevronDownIcon, FolderIcon } from '../ui/Icons';

export interface DataTableViewProps {
  cases: CaseItem[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  sortKey: 'reference' | 'dueDateTarget' | 'priority' | 'status';
  sortDir: 'asc' | 'desc';
  onSortChange: (key: 'reference' | 'dueDateTarget' | 'priority' | 'status') => void;
  visibleColumns: string[];
  onOpenCase: (caseId: string) => void;
}

/**
 * Semantic accessible data table (replaces role="presentation" defect).
 * Provides mobile card reflow (<768px) and desktop dense tabular layout.
 */
export function DataTableView({
  cases,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  sortKey,
  sortDir,
  onSortChange,
  visibleColumns,
  onOpenCase,
}: DataTableViewProps) {
  if (cases.length === 0) {
    return (
      <div className="bg-surface border border-line rounded-card">
        <EmptyState
          icon={<FolderIcon className="w-5 h-5" />}
          title="No matching records"
          description="Adjust your search term or active filters to see authorized matters."
        />
      </div>
    );
  }

  const allSelected = cases.length > 0 && cases.every((c) => selectedIds.includes(c.id));
  const show = (col: string) => visibleColumns.includes(col);

  const renderSortHeader = (
    key: 'reference' | 'dueDateTarget' | 'priority' | 'status',
    label: string
  ) => {
    const active = sortKey === key;
    return (
      <th
        scope="col"
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
        className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => onSortChange(key)}
          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          <span>{label}</span>
          {active && (
            <ChevronDownIcon
              className={`w-3 h-3 transition-transform ${sortDir === 'asc' ? 'rotate-180' : ''}`}
            />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="bg-surface border border-line rounded-card shadow-subtle overflow-hidden">
      {/* Desktop semantic table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse">
          <caption className="sr-only">Authorized TUGON case queue</caption>
          <thead className="bg-subtle/60 border-b border-line">
            <tr>
              <th scope="col" className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  aria-label="Select all visible cases"
                  className="rounded accent-[var(--accent-primary)]"
                />
              </th>
              {show('reference') && renderSortHeader('reference', 'Reference')}
              {show('subject') && (
                <th scope="col" className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted">
                  Subject
                </th>
              )}
              {show('category') && (
                <th scope="col" className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted">
                  Service
                </th>
              )}
              {show('step') && (
                <th scope="col" className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted">
                  Step
                </th>
              )}
              {show('assignee') && (
                <th scope="col" className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted">
                  Assignee
                </th>
              )}
              {show('due') && renderSortHeader('dueDateTarget', 'Due Date')}
              {show('status') && renderSortHeader('status', 'Status')}
              {show('timeliness') && (
                <th scope="col" className="px-3 py-2.5 text-left text-2xs font-semibold text-ink-muted">
                  Timeliness
                </th>
              )}
              <th scope="col" className="px-3 py-2.5 text-right text-2xs font-semibold text-ink-muted">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {cases.map((c) => (
              <tr
                key={c.id}
                className="hover:bg-subtle/40 transition-colors"
                style={{ height: 'var(--density-row-h)' }}
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(c.id)}
                    onChange={() => onToggleSelect(c.id)}
                    aria-label={`Select ${c.reference}`}
                    className="rounded accent-[var(--accent-primary)]"
                  />
                </td>
                {show('reference') && (
                  <td className="px-3 py-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenCase(c.id)}
                      className="font-mono text-xs font-semibold text-accent hover:underline tabular-nums"
                    >
                      {c.reference}
                    </button>
                  </td>
                )}
                {show('subject') && (
                  <td className="px-3 py-2 max-w-[340px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenCase(c.id)}
                        className="text-xs font-medium text-ink truncate hover:text-accent text-left"
                      >
                        {c.subject}
                      </button>
                      {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
                    </div>
                  </td>
                )}
                {show('category') && (
                  <td className="px-3 py-2 text-xs text-ink-secondary whitespace-nowrap">
                    {c.categoryCode}
                  </td>
                )}
                {show('step') && (
                  <td className="px-3 py-2 text-xs text-ink-secondary whitespace-nowrap">
                    {c.currentStepLabel}
                  </td>
                )}
                {show('assignee') && (
                  <td className="px-3 py-2 text-xs text-ink-secondary whitespace-nowrap">
                    {c.assigneeName}
                  </td>
                )}
                {show('due') && (
                  <td className="px-3 py-2 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                    {new Date(c.dueDateTarget).toLocaleDateString('en-PH')}
                  </td>
                )}
                {show('status') && (
                  <td className="px-3 py-2 whitespace-nowrap">
                    <StatusBadge status={c.status} />
                  </td>
                )}
                {show('timeliness') && (
                  <td className="px-3 py-2 whitespace-nowrap">
                    <TimelinessBadge timeliness={c.timeliness} compact />
                  </td>
                )}
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <Button size="sm" variant="ghost" onClick={() => onOpenCase(c.id)}>
                    Open
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card reflow */}
      <div className="md:hidden divide-y divide-line">
        {cases.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onOpenCase(c.id)}
            className="w-full text-left p-4 space-y-2 hover:bg-subtle/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                {c.reference}
              </span>
              <TimelinessBadge timeliness={c.timeliness} compact />
            </div>
            <div className="text-sm font-medium text-ink leading-snug">{c.subject}</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xs px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-secondary">
                {c.categoryCode} · {c.currentStepLabel}
              </span>
              <PriorityBadge priority={c.priority} />
              {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
            </div>
            <div className="flex items-center justify-between text-2xs text-ink-muted tabular-nums">
              <span>{c.assigneeName}</span>
              <span>Due {new Date(c.dueDateTarget).toLocaleDateString('en-PH')}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
