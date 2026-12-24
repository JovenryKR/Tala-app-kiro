'use client';

import React from 'react';
import { WORKFLOW_STEPS } from '@/lib/mockData';
import { CaseItem, WorkflowStepCode } from '@/lib/types';
import { AlertTriangleIcon } from './ui/Icons';

export interface Step {
  id: string;
  name: string;
  role: string;
  targetDays: number;
  openCount: number;
  overdueCount: number;
}

interface ProcessLaneProps {
  steps?: Step[];
  cases?: CaseItem[];
  categoryName?: string;
  activeStepFilter?: WorkflowStepCode | 'ALL';
  onStepSelect?: (stepCode: WorkflowStepCode | 'ALL') => void;
}

/**
 * Accessible horizontal process lane showing workflow stages and bottlenecks.
 * Supports both legacy `steps` prop and live `cases` aggregation.
 */
export default function ProcessLane({
  steps,
  cases,
  categoryName = 'Workflow',
  activeStepFilter = 'ALL',
  onStepSelect,
}: ProcessLaneProps) {
  const computedSteps: Step[] =
    steps ??
    WORKFLOW_STEPS.map((s) => {
      const matching = (cases || []).filter((c) => c.currentStepCode === s.code);
      const open = matching.filter((c) => c.status === 'open' || c.status === 'escalated');
      const overdue = open.filter((c) => c.timeliness === 'overdue');
      return {
        id: s.code,
        name: s.shortLabel,
        role: s.actingRole,
        targetDays: s.targetDays,
        openCount: open.length,
        overdueCount: overdue.length,
      };
    });

  const maxOverdue = Math.max(...computedSteps.map((s) => s.overdueCount), 0);
  const bottleneck = computedSteps.find(
    (s) => s.overdueCount === maxOverdue && maxOverdue > 0
  );

  return (
    <section
      aria-label={`${categoryName} process steps`}
      className="bg-surface border border-line rounded-card shadow-subtle overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-line">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-ink">{categoryName} process lane</h2>
          {activeStepFilter !== 'ALL' && onStepSelect && (
            <button
              type="button"
              onClick={() => onStepSelect('ALL')}
              className="text-2xs font-medium text-accent hover:underline"
            >
              Clear step filter
            </button>
          )}
        </div>
        {bottleneck ? (
          <div className="inline-flex items-center gap-1.5 text-2xs font-medium text-status-red bg-status-red-bg border border-status-red-border px-2 py-0.5 rounded-full">
            <AlertTriangleIcon className="w-3 h-3 shrink-0" />
            <span>
              Bottleneck: {bottleneck.name} ({bottleneck.overdueCount} overdue)
            </span>
          </div>
        ) : (
          <span className="text-2xs text-ink-muted">No overdue bottlenecks</span>
        )}
      </div>

      <div className="overflow-x-auto">
        <div className="grid grid-flow-col auto-cols-[minmax(150px,1fr)] divide-x divide-line">
          {computedSteps.map((step) => {
            const isBottleneck = step === bottleneck;
            const isSelected = activeStepFilter === step.id;
            const interactive = Boolean(onStepSelect);
            const inner = (
              <div className="w-full text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink truncate">{step.name}</span>
                  <span className="text-2xs text-ink-muted tabular-nums shrink-0">
                    {step.targetDays}d
                  </span>
                </div>
                <div className="text-2xs text-ink-muted truncate mt-0.5">{step.role}</div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-semibold text-ink tabular-nums">
                    {step.openCount}
                  </span>
                  {step.overdueCount > 0 ? (
                    <span className="text-2xs font-medium text-status-red tabular-nums">
                      {step.overdueCount} overdue
                    </span>
                  ) : (
                    <span className="text-2xs text-ink-muted">open</span>
                  )}
                </div>
              </div>
            );

            const classes = `p-3.5 transition-colors border-t-2 ${
              isSelected
                ? 'bg-accent-soft/50 border-t-accent'
                : isBottleneck
                  ? 'bg-status-red-bg/45 border-t-status-red hover:bg-status-red-bg/70'
                  : 'bg-surface border-t-transparent hover:bg-subtle/60'
            }`;

            if (interactive && onStepSelect) {
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() =>
                    onStepSelect(
                      isSelected ? 'ALL' : (step.id as WorkflowStepCode)
                    )
                  }
                  aria-pressed={isSelected}
                  className={classes}
                >
                  {inner}
                </button>
              );
            }

            return (
              <div key={step.id} className={classes}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
