'use client';

import React, { useState } from 'react';
import { WORKFLOW_STEPS } from '@/lib/mockData';
import { CaseItem, WorkflowStepCode } from '@/lib/types';
import { useTugonStore } from '@/lib/store';
import { RestrictedBadge, TimelinessBadge } from '../ui/Badge';

/**
 * Accessible Kanban Board view grouped by workflow step.
 * Enforces workflow validation on both drag-and-drop AND accessible keyboard dropdown moves.
 */
export function KanbanBoardView({
  cases,
  onOpenCase,
}: {
  cases: CaseItem[];
  onOpenCase: (caseId: string) => void;
}) {
  const transitionCaseStep = useTugonStore((s) => s.transitionCaseStep);
  const pushToast = useTugonStore((s) => s.pushToast);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const attemptMove = (caseItem: CaseItem, targetStep: WorkflowStepCode) => {
    if (caseItem.currentStepCode === targetStep) return;
    const res = transitionCaseStep(caseItem.id, targetStep, undefined, caseItem.revision);
    if (!res.ok) {
      pushToast({
        tone: 'error',
        title: 'Transition blocked by workflow rule',
        description: res.error,
      });
    }
  };

  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3">
        {WORKFLOW_STEPS.map((step) => {
          const items = cases.filter((c) => c.currentStepCode === step.code);
          return (
            <section
              key={step.code}
              aria-label={`${step.label} column (${items.length} cases)`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (!draggedId) return;
                const found = cases.find((c) => c.id === draggedId);
                if (found) attemptMove(found, step.code);
                setDraggedId(null);
              }}
              className="bg-subtle/60 border border-line rounded-card p-3 flex flex-col min-h-[320px]"
            >
              <div className="flex items-center justify-between mb-3 px-0.5">
                <div>
                  <h3 className="text-xs font-semibold text-ink">{step.shortLabel}</h3>
                  <p className="text-2xs text-ink-muted">{step.actingRole}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface border border-line text-2xs font-semibold text-ink tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {items.map((c) => (
                  <article
                    key={c.id}
                    draggable
                    onDragStart={() => setDraggedId(c.id)}
                    className="bg-surface border border-line rounded-control p-3 shadow-subtle hover:border-line-strong transition-colors space-y-2 cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCase(c.id)}
                        className="font-mono text-2xs font-semibold text-accent hover:underline tabular-nums"
                      >
                        {c.reference}
                      </button>
                      <span className="text-2xs text-ink-muted">{c.categoryCode}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCase(c.id)}
                      className="block text-left text-xs font-medium text-ink leading-snug hover:text-accent"
                    >
                      {c.subject}
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TimelinessBadge timeliness={c.timeliness} compact />
                      {c.categoryCode === 'W6' && <RestrictedBadge label="W6" />}
                    </div>
                    <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-2xs text-ink-muted">
                      <span className="truncate">{c.assigneeName}</span>
                      <select
                        aria-label={`Move ${c.reference} to step`}
                        value={c.currentStepCode}
                        onChange={(e) =>
                          attemptMove(c, e.target.value as WorkflowStepCode)
                        }
                        className="text-2xs bg-subtle border border-line rounded px-1.5 py-0.5 text-ink-secondary focus:border-accent focus:outline-none"
                      >
                        {WORKFLOW_STEPS.map((target) => (
                          <option key={target.code} value={target.code}>
                            {target.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                ))}
                {items.length === 0 && (
                  <div className="border border-dashed border-line-strong rounded-control p-4 text-center text-2xs text-ink-muted">
                    No matters at this step
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
