'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { TimelinessBadge, PriorityBadge, RestrictedBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import ProcessLane from '../ProcessLane';
import { WorkloadView } from '../views/WorkloadView';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { AlertTriangleIcon, ArrowRightIcon } from '../ui/Icons';

/**
 * Executive Oversight Workspace (Manager)
 * Hierarchy: 1) Pending Decisions -> 2) Escalated/Overdue -> 3) Bottlenecks -> 4) Workload -> 5) KPIs
 */
export function ExecutiveWorkspace() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);
  const [filterMode, setFilterMode] = useState<'all' | 'overdue' | 'decisions'>('all');

  if (!session) return null;

  const visible = getVisibleCases(session.user, session.activeRole, cases);
  const openCases = visible.filter((c) => c.status === 'open' || c.status === 'escalated');
  const overdueCases = openCases.filter((c) => c.timeliness === 'overdue');
  const pendingDecisions = openCases.filter((c) => c.currentStepCode === 'STEP_APPROVE');
  const w1Blockers = openCases.filter(
    (c) => c.categoryCode === 'W1' && c.spAuthorityApplies === 'unknown'
  );
  const closedCount = visible.filter((c) => c.status === 'closed').length;
  const onTimeRate =
    visible.length > 0
      ? Math.round(
          ((visible.length - overdueCases.length) / visible.length) * 100
        )
      : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Executive Oversight
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Exception-based summary of authorized institutional matters for {session.user.fullName}.
          </p>
        </div>
        <Link href="/analytics">
          <Button size="sm" variant="secondary" rightIcon={<ArrowRightIcon className="w-3.5 h-3.5" />}>
            Reports & KPIs
          </Button>
        </Link>
      </div>

      {/* 1. Exception-first KPI row with documented definitions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Pending executive decisions"
          value={pendingDecisions.length}
          tone="accent"
          helper="Queued for signature/approval"
          definition="Open cases currently in the Approval & Signature step within authorized office scope."
          scope="Current active cases"
          onClick={() => setFilterMode(filterMode === 'decisions' ? 'all' : 'decisions')}
        />
        <StatTile
          label="Overdue & escalated"
          value={overdueCases.length}
          tone={overdueCases.length > 0 ? 'overdue' : 'ontime'}
          helper={`${w1Blockers.length} blocked by W1 authority`}
          definition="Active cases past their computed working-day target date (excludes PH holidays)."
          scope="Authorized scope only"
          onClick={() => setFilterMode(filterMode === 'overdue' ? 'all' : 'overdue')}
        />
        <StatTile
          label="Active open caseload"
          value={openCases.length}
          helper={`${closedCount} closed in period`}
          definition="All open and escalated matters visible to your account (W6 membership-filtered)."
          scope="HDMP Legal Services"
        />
        <StatTile
          label="On-time compliance"
          value={`${onTimeRate}%`}
          tone={onTimeRate >= 85 ? 'ontime' : 'duesoon'}
          helper="Excluding overdue exceptions"
          definition="Share of authorized records not currently exceeding their computed target date."
          scope="Rolling baseline"
        />
      </div>

      {/* 2. Decisions requiring attention & escalated exceptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader
            title="Pending decisions & signatures"
            subtitle="Only matters at Approval & Signature authorized for Manager action"
            action={
              <Link href="/approvals" className="text-xs font-medium text-accent hover:underline">
                Open approval queue
              </Link>
            }
          />
          <div className="divide-y divide-line">
            {pendingDecisions.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">No pending executive approvals right now.</p>
            ) : (
              pendingDecisions.map((c) => {
                const blocked = c.categoryCode === 'W1' && c.spAuthorityApplies === 'unknown';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCaseDrawer(c.id)}
                    className="w-full text-left px-4 py-3 hover:bg-subtle/40 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                        {c.reference}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {blocked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-status-amber-bg border border-status-amber-border text-status-amber text-2xs font-medium">
                            <AlertTriangleIcon className="w-3 h-3" /> SP Check (N1)
                          </span>
                        )}
                        <TimelinessBadge timeliness={c.timeliness} compact />
                      </div>
                    </div>
                    <div className="text-xs font-medium text-ink">{c.subject}</div>
                    <div className="text-2xs text-ink-muted">
                      {c.categoryCode} · Owner: {c.ownerName}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Critical & overdue exceptions"
            subtitle="Escalated items requiring oversight or bottleneck intervention"
            action={
              <Link href="/cases" className="text-xs font-medium text-accent hover:underline">
                All queues
              </Link>
            }
          />
          <div className="divide-y divide-line">
            {overdueCases.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">No overdue exceptions in your authorized scope.</p>
            ) : (
              overdueCases.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCaseDrawer(c.id)}
                  className="w-full text-left px-4 py-3 hover:bg-subtle/40 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-status-red tabular-nums">
                      {c.reference}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
                      <PriorityBadge priority={c.priority} />
                    </div>
                  </div>
                  <div className="text-xs font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-ink-muted">
                    {c.currentStepLabel} · Assigned to {c.assigneeName} · Due{' '}
                    {new Date(c.dueDateTarget).toLocaleDateString('en-PH')}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* 3. Process Lane bottleneck monitoring */}
      <ProcessLane cases={visible} categoryName="Institutional workflow (W1–W7)" />

      {/* 4. Team workload */}
      <WorkloadView cases={visible} />

      <CaseDetailDrawer />
    </div>
  );
}
