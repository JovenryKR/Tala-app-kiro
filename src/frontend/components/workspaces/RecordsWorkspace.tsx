'use client';

import React from 'react';
import Link from 'next/link';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { TimelinessBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { AlertTriangleIcon, PlusIcon } from '../ui/Icons';

/**
 * Records & Registry Workspace
 * Prioritizes intake verification, duplicate detection, daily reconciliation (T21), and pending releases.
 */
export function RecordsWorkspace() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const configRevisions = useTugonStore((s) => s.configRevisions);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);

  if (!session) return null;

  const visible = getVisibleCases(session.user, session.activeRole, cases);
  const unverifiedIntake = visible.filter((c) => !c.intakeVerified);
  const duplicateSuspects = visible.filter((c) => c.isDuplicateSuspect);
  const readyForRelease = visible.filter((c) => c.currentStepCode === 'STEP_DISPATCH');
  const draftConfigs = configRevisions.filter((r) => r.status === 'draft');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Records & Registry
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Control numbering, intake reconciliation (T21), duplicate checks, release verification, and config approvals.
          </p>
        </div>
        <Link href="/intake">
          <Button size="sm" variant="primary" leftIcon={<PlusIcon className="w-3.5 h-3.5" />}>
            Register incoming
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Pending intake verification" value={unverifiedIntake.length} tone="duesoon" />
        <StatTile label="Duplicate flags" value={duplicateSuspects.length} tone={duplicateSuspects.length > 0 ? 'overdue' : 'ontime'} />
        <StatTile label="Ready for release" value={readyForRelease.length} tone="accent" />
        <StatTile label="Config drafts to review" value={draftConfigs.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader
            title="Daily intake reconciliation queue (T21)"
            subtitle="Records received awaiting verification or duplicate resolution"
          />
          <div className="divide-y divide-line">
            {unverifiedIntake.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">Daily intake log is fully reconciled.</p>
            ) : (
              unverifiedIntake.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCaseDrawer(c.id)}
                  className="w-full text-left px-4 py-3 hover:bg-subtle/40 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                      {c.reference}
                    </span>
                    {c.isDuplicateSuspect && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-status-amber-bg border border-status-amber-border text-status-amber text-2xs font-medium">
                        <AlertTriangleIcon className="w-3 h-3" /> Check duplicate
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-ink-muted">{c.originatingOffice}</div>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Approved releases & config review"
            subtitle="Finalize dispatches and approve configuration revisions"
            action={
              draftConfigs.length > 0 ? (
                <Link href="/admin" className="text-xs font-medium text-accent hover:underline">
                  Review config
                </Link>
              ) : undefined
            }
          />
          <div className="divide-y divide-line">
            {readyForRelease.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openCaseDrawer(c.id)}
                className="w-full text-left px-4 py-3 hover:bg-subtle/40 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-ink tabular-nums">
                    {c.reference}
                  </div>
                  <div className="text-xs text-ink-secondary truncate">{c.subject}</div>
                </div>
                <TimelinessBadge timeliness={c.timeliness} compact />
              </button>
            ))}
          </div>
        </Card>
      </div>

      <CaseDetailDrawer />
    </div>
  );
}
