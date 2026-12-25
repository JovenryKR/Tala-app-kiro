'use client';

import React from 'react';
import Link from 'next/link';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { RestrictedBadge, TimelinessBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { AlertTriangleIcon, FileTextIcon } from '../ui/Icons';

/**
 * Legal Operations Workspace (Legal Researcher & Legal Counsel)
 * Focuses on assigned matters, revision drafts, W1 SP checks (N1), and member W6 files.
 */
export function LegalOperationsWorkspace() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);

  if (!session) return null;

  const isCounsel = session.activeRole === 'legal_counsel';
  const visible = getVisibleCases(session.user, session.activeRole, cases);
  const myAssigned = visible.filter(
    (c) =>
      (c.assigneeUserId === session.user.id || c.ownerUserId === session.user.id) &&
      (c.status === 'open' || c.status === 'escalated')
  );
  const spChecks = visible.filter(
    (c) => c.categoryCode === 'W1' && c.spAuthorityApplies === 'unknown'
  );
  const w6MemberCases = visible.filter((c) => c.categoryCode === 'W6');
  const awaitingDocs = myAssigned.filter((c) => c.documents.some((d) => d.status === 'awaiting_clearance'));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            {isCounsel ? 'Legal Review & Counsel' : 'Legal Operations'}
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            {isCounsel
              ? 'Focused legal review queue, SP authority confirmations, and authorized W6 investigations.'
              : 'Draft correspondence, manage revisions without losing transaction context, and track deadlines.'}
          </p>
        </div>
        <Link href="/cases">
          <Button size="sm" variant="secondary" leftIcon={<FileTextIcon className="w-3.5 h-3.5" />}>
            Browse queues
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="My active matters" value={myAssigned.length} tone="accent" />
        <StatTile
          label="Drafts awaiting clearance"
          value={awaitingDocs.length}
          tone="duesoon"
        />
        <StatTile
          label="W1 SP checks needed"
          value={spChecks.length}
          tone={spChecks.length > 0 ? 'overdue' : 'ontime'}
          definition="Ruling N1: SP authority applicability must be set before Manager signing."
        />
        <StatTile
          label="Restricted W6 (member)"
          value={w6MemberCases.length}
          helper={w6MemberCases.length === 0 ? 'No active memberships' : 'Authorized member access'}
        />
      </div>

      {spChecks.length > 0 && (
        <div className="p-4 rounded-card border border-status-amber-border bg-status-amber-bg space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-status-amber">
            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            <span>Action needed: Confirm SP authority applicability (Ruling N1)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {spChecks.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant="secondary"
                onClick={() => openCaseDrawer(c.id)}
              >
                {c.reference} — {c.letterTypeName}
              </Button>
            ))}
          </div>
        </div>
      )}

      <Card>
        <CardHeader
          title="Active legal work queue"
          subtitle="Click any matter to inspect documents, versions, and workflow actions in context"
        />
        <div className="divide-y divide-line">
          {myAssigned.length === 0 ? (
            <p className="p-6 text-xs text-ink-muted">No open legal assignments right now.</p>
          ) : (
            myAssigned.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openCaseDrawer(c.id)}
                className="w-full text-left px-4 py-3.5 hover:bg-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                      {c.reference}
                    </span>
                    <span className="text-2xs px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-secondary">
                      {c.categoryCode} · {c.currentStepLabel}
                    </span>
                    {c.categoryCode === 'W6' && <RestrictedBadge label="W6 Member" />}
                  </div>
                  <div className="text-sm font-medium text-ink">{c.subject}</div>
                  <div className="text-2xs text-ink-muted">{c.requiredAction}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <TimelinessBadge timeliness={c.timeliness} compact />
                  <span className="text-2xs text-ink-muted tabular-nums">
                    Due {new Date(c.dueDateTarget).toLocaleDateString('en-PH')}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </Card>

      <CaseDetailDrawer />
    </div>
  );
}
