'use client';

import React, { useState } from 'react';
import { StatusBadge, TimelinessBadge } from './ui/Badge';

export interface CaseData {
  id: string;
  reference: string;
  letterType: string;
  subject: string;
  owner: string;
  status: 'open' | 'escalated' | 'closed' | 'archived';
  currentStep: string;
  dueDate: Date | null;
  createdAt: Date;
  timeliness: 'on-time' | 'due-soon' | 'overdue';
  custody: string;
  destination: string;
  history: Array<{
    date: Date;
    event: string;
    actor: string;
  }>;
}

interface CaseRecordProps {
  caseData: CaseData;
  onClose: () => void;
  isOpen: boolean;
}

export default function CaseRecord({
  caseData,
  onClose,
  isOpen,
}: CaseRecordProps): JSX.Element {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div
      className={`bg-surface border-l-4 border-accent p-4 ${isOpen ? 'block' : 'hidden'}`}
      role="region"
      aria-label={`Case details: ${caseData.reference}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 mb-3 border-b border-line">
        <div>
          <div className="font-mono font-semibold text-sm text-accent tabular-nums">
            {caseData.reference}
          </div>
          <div className="text-xs text-ink-secondary mt-0.5">{caseData.subject}</div>
        </div>
        <div className="flex gap-2">
          <StatusBadge status={caseData.status} />
          <TimelinessBadge timeliness={caseData.timeliness} compact />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3 text-xs">
        <div>
          <div className="text-2xs text-ink-muted">Letter Type</div>
          <div className="font-medium text-ink">{caseData.letterType}</div>
        </div>
        <div>
          <div className="text-2xs text-ink-muted">Owner</div>
          <div className="font-medium text-ink">{caseData.owner}</div>
        </div>
        <div>
          <div className="text-2xs text-ink-muted">Current Step</div>
          <div className="font-medium text-ink">{caseData.currentStep}</div>
        </div>
        <div>
          <div className="text-2xs text-ink-muted">Due Date</div>
          <div className="font-medium text-ink tabular-nums">
            {caseData.dueDate ? new Date(caseData.dueDate).toLocaleDateString('en-PH') : 'Not set'}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowHistory((v) => !v)}
        aria-expanded={showHistory}
        className="w-full text-left px-3 py-2 bg-subtle rounded-control text-xs font-medium text-ink flex justify-between items-center"
      >
        <span>History ({caseData.history.length} events)</span>
        <span>{showHistory ? 'Hide' : 'Show'}</span>
      </button>

      {showHistory && (
        <div className="mt-2 space-y-1.5">
          {caseData.history.map((event, idx) => (
            <div key={idx} className="text-2xs p-2 bg-subtle/60 rounded border-l-2 border-accent">
              <div className="font-semibold text-ink">{event.event}</div>
              <div className="text-ink-muted">
                {new Date(event.date).toLocaleString('en-PH')} · {event.actor}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="mt-3 text-xs font-medium text-accent hover:underline"
      >
        Close details
      </button>
    </div>
  );
}
