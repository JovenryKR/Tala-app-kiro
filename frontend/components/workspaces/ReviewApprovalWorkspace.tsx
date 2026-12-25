'use client';

import React, { useMemo } from 'react';
import { useTugonStore } from '@/lib/store';
import { getPermittedActions, getVisibleCases, ROLE_DEFINITIONS } from '@/lib/permissions';
import { Card, CardHeader } from '../ui/Card';
import { TimelinessBadge, RestrictedBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { AlertTriangleIcon, ShieldIcon } from '../ui/Icons';

/**
 * Centralized Review & Approval Workspace
 * Displays ONLY records requiring review, initialing, clearance, approval, or signing for the active role.
 */
export function ReviewApprovalWorkspace() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);

  const queue = useMemo(() => {
    if (!session) return [];
    const visible = getVisibleCases(session.user, session.activeRole, cases);
    return visible
      .filter((c) => c.status === 'open' || c.status === 'escalated')
      .map((c) => ({
        caseItem: c,
        actions: getPermittedActions(session.user, session.activeRole, c).filter((a) =>
          ['initial_w4', 'clear_legal', 'sign_approve', 'return_revision'].includes(a.id)
        ),
      }))
      .filter((entry) => entry.actions.length > 0);
  }, [session, cases]);

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">
          Reviews & Approvals
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Only items requiring action from your active role ({ROLE_DEFINITIONS[session.activeRole].label}) appear here.
        </p>
      </div>

      <Card>
        <CardHeader
          title={`Decision queue (${queue.length})`}
          subtitle="Open any item to inspect authoritative document versions, blockers, and confirmation consequences before deciding"
        />
        {queue.length === 0 ? (
          <EmptyState
            icon={<ShieldIcon className="w-5 h-5" />}
            title="Approval queue is clear"
            description="No matters currently require review, initialing, or signature under your active authority."
          />
        ) : (
          <div className="divide-y divide-line">
            {queue.map(({ caseItem: c, actions }) => {
              const authDoc = c.documents.find((d) => d.isAuthoritative);
              const primaryAction = actions[0];
              return (
                <div
                  key={c.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-subtle/40 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                        {c.reference}
                      </span>
                      <span className="text-2xs px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-secondary">
                        {c.categoryCode} · {c.currentStepLabel}
                      </span>
                      {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
                      <TimelinessBadge timeliness={c.timeliness} compact />
                    </div>
                    <div className="text-sm font-medium text-ink">{c.subject}</div>
                    <div className="text-2xs text-ink-secondary">
                      Required decision: <strong>{c.requiredAction}</strong>
                      {authDoc ? ` · Authoritative version: v${authDoc.versionNumber}` : ''}
                    </div>
                    {primaryAction.blockedReason && (
                      <div className="inline-flex items-center gap-1.5 text-2xs font-medium text-status-red">
                        <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{primaryAction.blockedReason}</span>
                      </div>
                    )}
                  </div>
                  <div className="shrink-0">
                    <Button variant="primary" size="sm" onClick={() => openCaseDrawer(c.id)}>
                      Inspect & decide
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <CaseDetailDrawer />
    </div>
  );
}
