'use client';

import React from 'react';
import Link from 'next/link';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { TimelinessBadge } from '../ui/Badge';
import { WorkloadView } from '../views/WorkloadView';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';

/**
 * Operational Supervision & Admin Head Workspace
 * Prioritizes W4 initialing queue (Ruling N4), pending acknowledgments, blocked items, and team workload.
 */
export function SupervisionWorkspace() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);

  if (!session) return null;

  const visible = getVisibleCases(session.user, session.activeRole, cases);
  const open = visible.filter((c) => c.status === 'open' || c.status === 'escalated');
  const w4InitialQueue = open.filter(
    (c) => c.categoryCode === 'W4' && c.currentStepCode === 'STEP_REVIEW'
  );
  const unacknowledged = open.filter((c) => !c.acknowledgedAt);
  const blocked = open.filter((c) => c.blockers.length > 0);
  const overdue = open.filter((c) => c.timeliness === 'overdue');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">
          Operational Supervision
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          W4 initialing authority (Ruling N4), pending acknowledgments, and team workload coordination.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="W4 initialing queue"
          value={w4InitialQueue.length}
          tone="accent"
          helper="Admin Head clears before signing"
          definition="W4 correspondence drafts awaiting supervisory initialing under Ruling N4."
        />
        <StatTile
          label="Pending acknowledgment"
          value={unacknowledged.length}
          tone={unacknowledged.length > 0 ? 'duesoon' : 'ontime'}
          helper="Assigned, not yet accepted"
        />
        <StatTile
          label="Blocked matters"
          value={blocked.length}
          tone={blocked.length > 0 ? 'overdue' : 'ontime'}
          helper="Requires intervention"
        />
        <StatTile
          label="Overdue team tasks"
          value={overdue.length}
          tone={overdue.length > 0 ? 'overdue' : 'ontime'}
          helper="Past working-day target"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader
            title="W4 Correspondence awaiting initials"
            subtitle="Separation of duties enforced: drafters cannot clear own drafts (N4)"
            action={
              <Link href="/approvals" className="text-xs font-medium text-accent hover:underline">
                Review queue
              </Link>
            }
          />
          <div className="divide-y divide-line">
            {w4InitialQueue.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">All W4 drafts have been initialed.</p>
            ) : (
              w4InitialQueue.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCaseDrawer(c.id)}
                  className="w-full text-left px-4 py-3 hover:bg-subtle/40 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                      {c.reference}
                    </span>
                    <TimelinessBadge timeliness={c.timeliness} compact />
                  </div>
                  <div className="text-xs font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-ink-muted">
                    Drafted by {c.ownerName} · {c.requiredAction}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Pending acknowledgment & blocked"
            subtitle="Follow up to prevent stalled turnaround times"
          />
          <div className="divide-y divide-line">
            {[...unacknowledged, ...blocked.filter((b) => b.acknowledgedAt)].length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">No unacknowledged or blocked items.</p>
            ) : (
              [...unacknowledged, ...blocked.filter((b) => b.acknowledgedAt)].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCaseDrawer(c.id)}
                  className="w-full text-left px-4 py-3 hover:bg-subtle/40 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                      {c.reference}
                    </span>
                    <TimelinessBadge timeliness={c.timeliness} compact />
                  </div>
                  <div className="text-xs font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-status-red">
                    {!c.acknowledgedAt ? `Awaiting acknowledgment by ${c.assigneeName}` : c.blockers[0]}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      <WorkloadView cases={visible} />
      <CaseDetailDrawer />
    </div>
  );
}
