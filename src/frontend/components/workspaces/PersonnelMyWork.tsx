'use client';

import React, { useMemo, useState } from 'react';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { TimelinessBadge, RestrictedBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { CheckCircleIcon } from '../ui/Icons';

type WorkSection = 'all' | 'acknowledge' | 'overdue' | 'due_soon' | 'active' | 'closed';

/**
 * Asana-inspired personal My Work hub.
 * Distinguishes formal institutional assignments from personal focus flags.
 */
export function PersonnelMyWork() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);
  const acknowledgeCase = useTugonStore((s) => s.acknowledgeCase);
  const [section, setSection] = useState<WorkSection>('all');

  const buckets = useMemo(() => {
    if (!session) {
      return { mine: [], acknowledge: [], overdue: [], dueSoon: [], active: [], closed: [] };
    }
    const visible = getVisibleCases(session.user, session.activeRole, cases);
    const mine = visible.filter(
      (c) => c.assigneeUserId === session.user.id || c.ownerUserId === session.user.id
    );
    return {
      mine,
      acknowledge: mine.filter((c) => !c.acknowledgedAt && c.status !== 'closed'),
      overdue: mine.filter((c) => c.timeliness === 'overdue' && c.status !== 'closed'),
      dueSoon: mine.filter((c) => c.timeliness === 'due-soon' && c.status !== 'closed'),
      active: mine.filter((c) => c.status === 'open' || c.status === 'escalated'),
      closed: mine.filter((c) => c.status === 'closed'),
    };
  }, [session, cases]);

  if (!session) return null;

  const displayed =
    section === 'acknowledge'
      ? buckets.acknowledge
      : section === 'overdue'
        ? buckets.overdue
        : section === 'due_soon'
          ? buckets.dueSoon
          : section === 'active'
            ? buckets.active
            : section === 'closed'
              ? buckets.closed
              : buckets.active;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">My Work</h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Focused view of formal institutional assignments owned or assigned to {session.user.fullName}.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Pending acknowledgment"
          value={buckets.acknowledge.length}
          tone={buckets.acknowledge.length > 0 ? 'duesoon' : 'ontime'}
          onClick={() => setSection('acknowledge')}
        />
        <StatTile
          label="Overdue"
          value={buckets.overdue.length}
          tone={buckets.overdue.length > 0 ? 'overdue' : 'ontime'}
          onClick={() => setSection('overdue')}
        />
        <StatTile
          label="Due soon"
          value={buckets.dueSoon.length}
          tone="accent"
          onClick={() => setSection('due_soon')}
        />
        <StatTile
          label="Recently completed"
          value={buckets.closed.length}
          tone="ontime"
          onClick={() => setSection('closed')}
        />
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-line pb-2">
        {(
          [
            { id: 'all', label: `All Active (${buckets.active.length})` },
            { id: 'acknowledge', label: `Needs Acknowledgment (${buckets.acknowledge.length})` },
            { id: 'overdue', label: `Overdue (${buckets.overdue.length})` },
            { id: 'due_soon', label: `Due Soon (${buckets.dueSoon.length})` },
            { id: 'closed', label: `Completed (${buckets.closed.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-3 py-1.5 rounded-control text-xs font-medium transition-colors ${
              section === tab.id
                ? 'bg-accent-soft text-accent border border-accent-border'
                : 'text-ink-secondary hover:bg-subtle border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Assigned matters"
          subtitle="Select any record to inspect documents, subtasks, and workflow actions"
        />
        <div className="divide-y divide-line">
          {displayed.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-muted flex flex-col items-center gap-2">
              <CheckCircleIcon className="w-5 h-5 text-status-green" />
              <span>Nothing waiting in this bucket.</span>
            </div>
          ) : (
            displayed.map((c) => (
              <div
                key={c.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => openCaseDrawer(c.id)}
                  className="text-left min-w-0 flex-1 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                      {c.reference}
                    </span>
                    <span className="text-2xs px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-secondary">
                      {c.categoryCode} · {c.currentStepLabel}
                    </span>
                    {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
                  </div>
                  <div className="text-sm font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-ink-muted">{c.requiredAction}</div>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <TimelinessBadge timeliness={c.timeliness} compact />
                  {!c.acknowledgedAt && c.assigneeUserId === session.user.id && (
                    <Button size="sm" variant="primary" onClick={() => acknowledgeCase(c.id)}>
                      Acknowledge
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => openCaseDrawer(c.id)}>
                    Open
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <CaseDetailDrawer />
    </div>
  );
}
