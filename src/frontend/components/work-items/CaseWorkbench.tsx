'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CaseItem, SpAuthorityState, WorkflowStepCode } from '@/lib/types';
import { useTugonStore } from '@/lib/store';
import { getPermittedActions, ROLE_DEFINITIONS } from '@/lib/permissions';
import { WORKFLOW_STEPS } from '@/lib/mockData';
import {
  PriorityBadge,
  RestrictedBadge,
  StatusBadge,
  TimelinessBadge,
} from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';
import { EmptyState } from '../ui/Feedback';
import LetterComposer from '../LetterComposer';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CopyIcon,
  FileTextIcon,
  LockIcon,
  PlusIcon,
  PrinterIcon,
  StarIcon,
} from '../ui/Icons';

type WorkbenchTab = 'overview' | 'documents' | 'custody' | 'audit';

export function CaseWorkbench({
  caseItem,
  embedded = false,
}: {
  caseItem: CaseItem;
  embedded?: boolean;
}) {
  const session = useTugonStore((s) => s.session);
  const transmittals = useTugonStore((s) => s.transmittals);
  const favoriteCaseIds = useTugonStore((s) => s.favoriteCaseIds);
  const toggleFavorite = useTugonStore((s) => s.toggleFavoriteCase);
  const acknowledgeCase = useTugonStore((s) => s.acknowledgeCase);
  const transitionCaseStep = useTugonStore((s) => s.transitionCaseStep);
  const setSpAuthority = useTugonStore((s) => s.setSpAuthority);
  const recordW7Turnover = useTugonStore((s) => s.recordW7Turnover);
  const recordW7Enactment = useTugonStore((s) => s.recordW7Enactment);
  const toggleSubtask = useTugonStore((s) => s.toggleSubtask);
  const addComment = useTugonStore((s) => s.addComment);
  const pushToast = useTugonStore((s) => s.pushToast);

  const [tab, setTab] = useState<WorkbenchTab>('overview');
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    consequences: string[];
    tone: 'primary' | 'danger';
    targetStep?: WorkflowStepCode;
    actionId: string;
  } | null>(null);
  const [actionError, setActionError] = useState('');
  const [conflictBanner, setConflictBanner] = useState('');

  if (!session) return null;

  const isFavorite = favoriteCaseIds.includes(caseItem.id);
  const permittedActions = getPermittedActions(session.user, session.activeRole, caseItem);
  const relatedTransmittals = transmittals.filter((t) => t.caseId === caseItem.id);
  const currentStepIdx = WORKFLOW_STEPS.findIndex((s) => s.code === caseItem.currentStepCode);
  const authoritativeDoc = caseItem.documents.find((d) => d.isAuthoritative);

  const handleActionClick = (actionId: string) => {
    setActionError('');
    setConflictBanner('');

    if (actionId === 'acknowledge') {
      acknowledgeCase(caseItem.id);
      return;
    }
    if (actionId === 'record_turnover') {
      setConfirmAction({
        actionId,
        title: 'Record W7 Focal Turnover',
        description: `Record focal office receipt for ${caseItem.reference}.`,
        consequences: [
          'Marks TUGON turnover milestone complete.',
          'Does NOT mark the instrument as enacted or adopted (Ruling 7.1).',
          'Commissioned follow-through remains open if requested.',
        ],
        tone: 'primary',
      });
      return;
    }

    const action = permittedActions.find((a) => a.id === actionId);
    if (!action || !action.targetStep) return;

    setConfirmAction({
      actionId,
      targetStep: action.targetStep,
      title: action.label,
      description: `Apply "${action.label}" to ${caseItem.reference} (revision ${caseItem.revision}).`,
      consequences:
        actionId === 'return_revision'
          ? [
              'Returns matter to Submission & Intake for revision.',
              'Supersedes prior clearance on active drafts (T05).',
              'Appends immutable audit event with your active role.',
            ]
          : actionId === 'sign_approve'
            ? [
                'Records approval under your verified institutional role.',
                'Advances matter to Dispatch & Custody.',
                'Cannot be silently overwritten; corrections require a new event.',
              ]
            : actionId === 'close_case'
              ? [
                  'Marks case closed with verified completion evidence.',
                  'Prevents accidental overwriting of finalized documents.',
                ]
              : ['Updates workflow state and appends an immutable audit record.'],
      tone: action.tone === 'danger' ? 'danger' : 'primary',
    });
  };

  const executeConfirmedAction = () => {
    if (!confirmAction) return;
    if (confirmAction.actionId === 'record_turnover') {
      recordW7Turnover(caseItem.id, 'Focal office receipt verified via workbench.');
      setConfirmAction(null);
      return;
    }
    if (confirmAction.targetStep) {
      const result = transitionCaseStep(
        caseItem.id,
        confirmAction.targetStep,
        `${confirmAction.title} executed by ${session.user.fullName}`,
        caseItem.revision
      );
      if (!result.ok) {
        if (result.conflict) setConflictBanner(result.error || 'Conflict detected');
        else setActionError(result.error || 'Action failed');
      }
    }
    setConfirmAction(null);
  };

  const copyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/cases/${caseItem.id}`);
      pushToast({ tone: 'info', title: 'Direct link copied' });
    }
  };

  return (
    <div className={embedded ? '' : 'space-y-5'}>
      {/* Record header */}
      <div className={`${embedded ? 'px-5 py-4 border-b border-line' : 'bg-surface border border-line rounded-card p-5 shadow-subtle'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                {caseItem.reference}
              </span>
              <span className="text-2xs px-2 py-0.5 rounded bg-subtle border border-line text-ink-secondary font-medium">
                {caseItem.categoryCode} · {caseItem.letterTypeName}
              </span>
              {caseItem.categoryCode === 'W6' && <RestrictedBadge />}
              <span className="text-2xs text-ink-muted tabular-nums">
                rev {caseItem.revision}
              </span>
            </div>
            <h1 className={`${embedded ? 'text-base' : 'text-xl'} font-semibold text-ink mt-1.5 leading-snug`}>
              {caseItem.subject}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={caseItem.status} />
              <TimelinessBadge timeliness={caseItem.timeliness} />
              <PriorityBadge priority={caseItem.priority} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 no-print">
            <Button
              size="sm"
              variant="ghost"
              aria-label={isFavorite ? 'Unpin record' : 'Pin record'}
              onClick={() => toggleFavorite(caseItem.id)}
              leftIcon={<StarIcon filled={isFavorite} className={`w-3.5 h-3.5 ${isFavorite ? 'text-status-amber' : ''}`} />}
            >
              {isFavorite ? 'Pinned' : 'Pin'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={copyLink}
              leftIcon={<CopyIcon className="w-3.5 h-3.5" />}
            >
              Copy link
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.print()}
              leftIcon={<PrinterIcon className="w-3.5 h-3.5" />}
            >
              Print
            </Button>
          </div>
        </div>
      </div>

      {/* Main 2-column workspace (Primary Area + Contextual Authority Panel) */}
      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-5 ${embedded ? 'p-5' : ''}`}>
        {/* Primary work column */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          {conflictBanner && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-card border border-status-amber-border bg-status-amber-bg text-xs text-status-amber"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Concurrent edit conflict detected (T19)</div>
                <p className="mt-0.5 text-ink-secondary">{conflictBanner}</p>
              </div>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-card border border-status-red-border bg-status-red-bg text-xs text-status-red"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Step progress strip */}
          <div className="bg-surface border border-line rounded-card p-4 overflow-x-auto">
            <div className="text-2xs font-medium text-ink-muted mb-2.5">Workflow progression</div>
            <div className="flex items-center gap-1 min-w-[420px]">
              {WORKFLOW_STEPS.map((s, idx) => {
                const done = idx < currentStepIdx || caseItem.status === 'closed';
                const current = idx === currentStepIdx && caseItem.status !== 'closed';
                return (
                  <div key={s.code} className="flex-1">
                    <div
                      className={`h-1.5 rounded-full ${
                        done
                          ? 'bg-status-green'
                          : current
                            ? 'bg-accent'
                            : 'bg-line'
                      }`}
                    />
                    <div
                      className={`text-2xs mt-1.5 truncate ${
                        current
                          ? 'font-semibold text-accent'
                          : done
                            ? 'text-ink-secondary'
                            : 'text-ink-muted'
                      }`}
                    >
                      {s.shortLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section tabs */}
          <div className="bg-surface border border-line rounded-card overflow-hidden">
            <div
              role="tablist"
              aria-label="Case detail sections"
              className="flex border-b border-line overflow-x-auto no-print"
            >
              {(
                [
                  { id: 'overview', label: 'Overview & Tasks' },
                  { id: 'documents', label: `Documents (${caseItem.documents.length})` },
                  { id: 'custody', label: `Custody (${relatedTransmittals.length})` },
                  { id: 'audit', label: `Audit Trail (${caseItem.history.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                    tab === t.id
                      ? 'border-accent text-accent'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {tab === 'overview' && (
                <>
                  {/* Required next action banner */}
                  <div className="p-3.5 rounded-control border border-accent-border bg-accent-soft/45">
                    <div className="text-2xs font-medium text-accent">Next required action</div>
                    <div className="text-sm font-semibold text-ink mt-0.5">
                      {caseItem.requiredAction}
                    </div>
                  </div>

                  {/* Blockers */}
                  {caseItem.blockers.length > 0 && (
                    <div className="p-3.5 rounded-control border border-status-red-border bg-status-red-bg space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-status-red">
                        <AlertTriangleIcon className="w-4 h-4" />
                        <span>Active blockers</span>
                      </div>
                      {caseItem.blockers.map((b) => (
                        <p key={b} className="text-xs text-ink-secondary pl-5">
                          {b}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* W1 SP Authority Control (Ruling N1) */}
                  {caseItem.categoryCode === 'W1' && (
                    <div className="p-4 rounded-control border border-line bg-subtle/40 space-y-2.5">
                      <div>
                        <h3 className="text-xs font-semibold text-ink">
                          Sangguniang Panlalawigan (SP) Authority Check — Ruling N1
                        </h3>
                        <p className="text-2xs text-ink-muted mt-0.5">
                          Legal must explicitly record whether SP authority applies before Manager signature or case closure.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { id: 'confirmed', label: 'SP authority required' },
                            { id: 'not_applicable', label: 'Not applicable' },
                            { id: 'unknown', label: 'Unknown (blocks signing)' },
                          ] as Array<{ id: SpAuthorityState; label: string }>
                        ).map((opt) => {
                          const canEdit = ['legal_counsel', 'manager'].includes(session.activeRole);
                          const selected = caseItem.spAuthorityApplies === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!canEdit}
                              onClick={() => setSpAuthority(caseItem.id, opt.id)}
                              className={`px-3 py-1.5 rounded-control border text-xs font-medium transition-colors disabled:opacity-60 ${
                                selected
                                  ? 'border-accent bg-accent-soft text-accent'
                                  : 'border-line-strong bg-surface text-ink-secondary hover:bg-subtle'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* W7 Turnover vs Enactment Panel (Ruling 7.1) */}
                  {caseItem.categoryCode === 'W7' && (
                    <div className="p-4 rounded-control border border-line bg-subtle/40 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-control bg-surface border border-line">
                        <div className="text-2xs text-ink-muted">Focal Turnover (TUGON endpoint)</div>
                        <div className="text-xs font-semibold text-ink mt-1">
                          {caseItem.turnoverRecordedAt
                            ? `Recorded ${new Date(caseItem.turnoverRecordedAt).toLocaleDateString('en-PH')}`
                            : 'Pending turnover'}
                        </div>
                      </div>
                      <div className="p-3 rounded-control bg-surface border border-line">
                        <div className="text-2xs text-ink-muted">Formal Enactment / Adoption</div>
                        <div className="text-xs font-semibold text-ink mt-1">
                          {caseItem.enactmentRecordedAt
                            ? `Recorded ${new Date(caseItem.enactmentRecordedAt).toLocaleDateString('en-PH')}`
                            : 'Separate step — not yet enacted'}
                        </div>
                        {!caseItem.enactmentRecordedAt &&
                          caseItem.turnoverRecordedAt &&
                          ['manager', 'records'].includes(session.activeRole) && (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="mt-2"
                              onClick={() =>
                                recordW7Enactment(caseItem.id, 'Confirmed adopted by legislative secretariat.')
                              }
                            >
                              Record enactment
                            </Button>
                          )}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-semibold text-ink mb-1">Description</h3>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {caseItem.description}
                    </p>
                  </div>

                  {/* Subtasks */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-semibold text-ink">
                        Checklist & subtasks ({caseItem.subtasks.filter((s) => s.completed).length}/
                        {caseItem.subtasks.length})
                      </h3>
                    </div>
                    {caseItem.subtasks.length === 0 ? (
                      <p className="text-xs text-ink-muted">No subtasks recorded for this matter.</p>
                    ) : (
                      <ul className="divide-y divide-line border border-line rounded-control">
                        {caseItem.subtasks.map((st) => (
                          <li key={st.id} className="flex items-center gap-3 px-3 py-2.5 text-xs">
                            <input
                              type="checkbox"
                              checked={st.completed}
                              onChange={() => toggleSubtask(caseItem.id, st.id)}
                              className="rounded accent-[var(--accent-primary)]"
                            />
                            <span
                              className={`flex-1 ${
                                st.completed ? 'line-through text-ink-muted' : 'text-ink'
                              }`}
                            >
                              {st.title}
                            </span>
                            <span className="text-2xs text-ink-muted hidden sm:inline">
                              {st.assigneeName}
                            </span>
                            <span className="text-2xs text-ink-muted tabular-nums">
                              {st.dueDate}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Internal comments (never shown to requester) */}
                  {session.activeRole !== 'requester' && (
                    <div>
                      <h3 className="text-xs font-semibold text-ink mb-2">
                        Internal discussion
                      </h3>
                      <div className="space-y-2 mb-3">
                        {caseItem.comments.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-control bg-subtle/50 border border-line text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-ink">
                                {c.authorName}{' '}
                                <span className="font-normal text-ink-muted">
                                  ({ROLE_DEFINITIONS[c.authorRole].shortLabel})
                                </span>
                              </span>
                              <span className="text-2xs text-ink-muted tabular-nums">
                                {new Date(c.createdAt).toLocaleString('en-PH')}
                              </span>
                            </div>
                            <p className="text-ink-secondary mt-1">{c.body}</p>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!commentText.trim()) return;
                          addComment(caseItem.id, commentText, true);
                          setCommentText('');
                        }}
                        className="flex gap-2 no-print"
                      >
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add an internal note (hidden from external requesters)…"
                          className="flex-1 h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Post
                        </Button>
                      </form>
                    </div>
                  )}
                </>
              )}

              {tab === 'documents' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-ink">Document versions</h3>
                      <p className="text-2xs text-ink-muted">
                        Authoritative version is highlighted. Any revision requires fresh clearance (T05).
                      </p>
                    </div>
                    {['legal_researcher', 'legal_counsel', 'admin_head', 'manager'].includes(
                      session.activeRole
                    ) && (
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
                        onClick={() => setComposerOpen(true)}
                      >
                        Compose letter
                      </Button>
                    )}
                  </div>

                  {caseItem.documents.length === 0 ? (
                    <EmptyState
                      icon={<FileTextIcon className="w-5 h-5" />}
                      title="No correspondence versions yet"
                      description="Use Compose letter to draft from an approved template with automatic version numbering."
                    />
                  ) : (
                    <div className="space-y-3">
                      {caseItem.documents
                        .slice()
                        .sort((a, b) => b.versionNumber - a.versionNumber)
                        .map((doc) => (
                          <div
                            key={doc.id}
                            className={`p-4 rounded-control border ${
                              doc.isAuthoritative
                                ? 'border-accent-border bg-accent-soft/20'
                                : 'border-line bg-subtle/30 opacity-85'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                                  v{doc.versionNumber}
                                </span>
                                <span className="text-xs font-semibold text-ink">
                                  {doc.title}
                                </span>
                                {doc.isAuthoritative && (
                                  <span className="text-2xs px-1.5 py-0.5 rounded bg-accent text-accent-ink font-medium">
                                    Authoritative
                                  </span>
                                )}
                              </div>
                              <span className="text-2xs px-2 py-0.5 rounded border border-line bg-surface text-ink-secondary capitalize font-medium">
                                {doc.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-2xs text-ink-muted mt-1">
                              Saved by {doc.authorName} · {doc.paperSize} ·{' '}
                              {new Date(doc.savedAt).toLocaleString('en-PH')}
                            </p>
                            {doc.changeNote && (
                              <p className="text-2xs text-ink-secondary mt-1.5 italic">
                                Note: {doc.changeNote}
                              </p>
                            )}
                            <div className="mt-2.5 p-3 rounded bg-surface border border-line text-xs text-ink-secondary whitespace-pre-wrap leading-relaxed">
                              {doc.body}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'custody' && (
                <div className="space-y-3">
                  {relatedTransmittals.length === 0 ? (
                    <EmptyState
                      icon={<LockIcon className="w-5 h-5" />}
                      title="No transmittals dispatched"
                      description="Transmittals and QR custody receipts appear here once this matter is dispatched."
                    />
                  ) : (
                    relatedTransmittals.map((tr) => (
                      <div key={tr.id} className="p-4 rounded-control border border-line space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {tr.reference}
                          </span>
                          <span className="text-2xs px-2 py-0.5 rounded bg-subtle border border-line capitalize font-medium">
                            {tr.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-ink-secondary">
                          {tr.fromOffice} → {tr.destinationOffice} · Carrier: {tr.carrierName}
                        </div>
                        <div className="text-2xs text-ink-muted font-mono">
                          QR: {tr.qrPayload}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'audit' && (
                <ol className="relative border-l border-line ml-2 space-y-4">
                  {caseItem.history
                    .slice()
                    .reverse()
                    .map((event) => (
                      <li key={event.id} className="ml-4">
                        <span className="absolute -left-1.5 mt-1 w-3 h-3 rounded-full bg-surface border-2 border-accent" />
                        <div className="text-xs font-semibold text-ink">{event.summary}</div>
                        <div className="text-2xs text-ink-muted mt-0.5 tabular-nums">
                          {new Date(event.timestamp).toLocaleString('en-PH')} · {event.actorName} (
                          {ROLE_DEFINITIONS[event.actorRole]?.shortLabel || event.actorRole})
                        </div>
                      </li>
                    ))}
                </ol>
              )}
            </div>
          </div>
        </div>

        {/* Right contextual authority & actions panel */}
        <aside className="space-y-4 min-w-0">
          {/* Action panel */}
          <div className="bg-surface border border-line rounded-card p-4 shadow-subtle space-y-3 no-print">
            <h2 className="text-xs font-semibold text-ink">Authorized actions</h2>
            {permittedActions.length === 0 ? (
              <p className="text-xs text-ink-muted leading-relaxed">
                No workflow transition actions are required from your active role ({ROLE_DEFINITIONS[session.activeRole].label}) at this stage.
              </p>
            ) : (
              <div className="space-y-2">
                {permittedActions.map((action) => (
                  <div key={action.id} className="space-y-1">
                    <Button
                      variant={action.tone}
                      className="w-full"
                      disabled={action.disabled}
                      onClick={() => handleActionClick(action.id)}
                    >
                      {action.label}
                    </Button>
                    <p className="text-2xs text-ink-muted px-1">
                      {action.blockedReason ? (
                        <span className="text-status-red font-medium">{action.blockedReason}</span>
                      ) : (
                        action.description
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Responsibilities & Accountability */}
          <div className="bg-surface border border-line rounded-card p-4 shadow-subtle space-y-3">
            <h2 className="text-xs font-semibold text-ink">Accountability & custody</h2>
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-2xs text-ink-muted">Accountable owner</dt>
                <dd className="font-medium text-ink mt-0.5">{caseItem.ownerName}</dd>
              </div>
              <div>
                <dt className="text-2xs text-ink-muted">Current action assignee</dt>
                <dd className="font-medium text-ink mt-0.5">{caseItem.assigneeName}</dd>
              </div>
              <div>
                <dt className="text-2xs text-ink-muted">Document custodian</dt>
                <dd className="font-medium text-ink mt-0.5">{caseItem.custodianName}</dd>
              </div>
              <div className="pt-2 border-t border-line">
                <dt className="text-2xs text-ink-muted">Originating office</dt>
                <dd className="text-ink-secondary mt-0.5">{caseItem.originatingOffice}</dd>
              </div>
              <div>
                <dt className="text-2xs text-ink-muted">Destination office</dt>
                <dd className="text-ink-secondary mt-0.5">{caseItem.destinationOffice}</dd>
              </div>
            </dl>
          </div>

          {/* Deadlines (read-only computed) */}
          <div className="bg-surface border border-line rounded-card p-4 shadow-subtle space-y-2.5">
            <h2 className="text-xs font-semibold text-ink">Computed deadlines</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Target date</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {new Date(caseItem.dueDateTarget).toLocaleDateString('en-PH')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Original deadline</dt>
                <dd className="text-ink-secondary tabular-nums">
                  {new Date(caseItem.dueDateOriginal).toLocaleDateString('en-PH')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Acknowledged</dt>
                <dd className="text-ink-secondary">
                  {caseItem.acknowledgedAt ? (
                    <span className="inline-flex items-center gap-1 text-status-green">
                      <CheckCircleIcon className="w-3.5 h-3.5" /> Yes
                    </span>
                  ) : (
                    'Pending'
                  )}
                </dd>
              </div>
            </dl>
            <p className="text-2xs text-ink-muted pt-1 border-t border-line">
              Deadlines are computed server-side from working days and holiday calendars.
            </p>
          </div>

          {authoritativeDoc && (
            <div className="bg-surface border border-line rounded-card p-4 shadow-subtle text-xs">
              <div className="text-2xs text-ink-muted">Active document</div>
              <div className="font-semibold text-ink mt-0.5">
                {authoritativeDoc.title} (v{authoritativeDoc.versionNumber})
              </div>
              <div className="text-2xs text-ink-secondary mt-0.5 capitalize">
                Status: {authoritativeDoc.status.replace('_', ' ')}
              </div>
            </div>
          )}

          {caseItem.linkedCaseIds.length > 0 && (
            <div className="bg-surface border border-line rounded-card p-4 shadow-subtle text-xs space-y-1.5">
              <div className="text-xs font-semibold text-ink">Linked matters</div>
              {caseItem.linkedCaseIds.map((id) => (
                <Link
                  key={id}
                  href={`/cases/${id}`}
                  className="block text-xs text-accent hover:underline font-mono"
                >
                  Open {id}
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      {confirmAction && (
        <ConfirmDialog
          open
          onClose={() => setConfirmAction(null)}
          onConfirm={executeConfirmedAction}
          title={confirmAction.title}
          description={confirmAction.description}
          consequences={confirmAction.consequences}
          tone={confirmAction.tone}
          confirmLabel={confirmAction.title}
        />
      )}

      {composerOpen && (
        <LetterComposer
          caseId={caseItem.id}
          categoryCode={caseItem.categoryCode}
          caseReference={caseItem.reference}
          onClose={() => setComposerOpen(false)}
          onSuccess={() => setTab('documents')}
        />
      )}
    </div>
  );
}
