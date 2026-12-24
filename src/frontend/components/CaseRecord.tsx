import React, { useState } from 'react';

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

/**
 * Expandable case record showing details inline
 * T17: Keyboard accessible (Enter/Space to expand, Escape to close)
 */
export default function CaseRecord({
  caseData,
  onClose,
  isOpen,
}: CaseRecordProps): JSX.Element {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const statusColor =
    caseData.timeliness === 'overdue'
      ? 'text-status-red'
      : caseData.timeliness === 'due-soon'
        ? 'text-status-amber'
        : 'text-status-green';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setExpandedSection(expandedSection ? null : 'details');
    }
  };

  return (
    <div
      className={`
        bg-white border-l-4 border-tugon-rose rounded-r-lg p-4 mt-2 shadow-sm
        focus-within:ring-2 focus-within:ring-tugon-rose focus-within:ring-offset-2
        ${isOpen ? 'block' : 'hidden'}
      `}
      role="region"
      aria-label={`Case details: ${caseData.reference}`}
      aria-expanded={isOpen}
    >
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4 pb-4 border-b border-gray-200">
        <div>
          <div className="font-bold text-lg text-gray-900">{caseData.reference}</div>
          <div className="text-sm text-gray-600 mt-1">{caseData.subject}</div>
        </div>
        <div className="flex gap-2">
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              caseData.status === 'closed'
                ? 'bg-status-green/20 text-status-green'
                : caseData.status === 'escalated'
                  ? 'bg-status-red/20 text-status-red'
                  : 'bg-blue-100 text-blue-900'
            }`}
          >
            {caseData.status}
          </span>
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColor}`}>
            {caseData.timeliness === 'overdue'
              ? '🔴 Overdue'
              : caseData.timeliness === 'due-soon'
                ? '🟡 Due soon'
                : '🟢 On time'}
          </span>
        </div>
      </div>

      {/* Key information grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div>
          <div className="text-xs font-semibold text-gray-600">Letter Type</div>
          <div className="text-sm font-bold text-gray-900">{caseData.letterType}</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-gray-600">Owner</div>
          <div className="text-sm font-bold text-gray-900">{caseData.owner}</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-gray-600">Current Step</div>
          <div className="text-sm font-bold text-gray-900">{caseData.currentStep}</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-gray-600">Due Date</div>
          <div className="text-sm font-bold text-gray-900">
            {caseData.dueDate
              ? new Date(caseData.dueDate).toLocaleDateString()
              : 'Not set'}
          </div>
        </div>
      </div>

      {/* Custody and destination */}
      <div className="bg-gray-50 rounded p-3 mb-4">
        <div className="text-xs font-semibold text-gray-600 mb-2">Current Location</div>
        <div className="flex gap-4">
          <div>
            <div className="text-xs text-gray-600">Held by</div>
            <div className="font-bold text-gray-900">{caseData.custody}</div>
          </div>
          <div>
            <div className="text-xs text-gray-600">Destination</div>
            <div className="font-bold text-gray-900">{caseData.destination}</div>
          </div>
        </div>
      </div>

      {/* Collapsible history */}
      <button
        onClick={() => setExpandedSection(expandedSection === 'history' ? null : 'history')}
        onKeyDown={handleKeyDown}
        className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded font-semibold text-sm text-gray-900 flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-tugon-rose"
        aria-expanded={expandedSection === 'history'}
      >
        <span>📋 History ({caseData.history.length} events)</span>
        <span>{expandedSection === 'history' ? '▼' : '▶'}</span>
      </button>

      {expandedSection === 'history' && (
        <div className="mt-3 space-y-2">
          {caseData.history.map((event, idx) => (
            <div
              key={idx}
              className="text-xs p-2 bg-gray-50 rounded border-l-2 border-tugon-rose"
            >
              <div className="font-bold text-gray-900">{event.event}</div>
              <div className="text-gray-600">
                {new Date(event.date).toLocaleString()} · {event.actor}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Close button */}
      <button
        onClick={onClose}
        className="mt-4 text-sm font-semibold text-tugon-rose hover:text-tugon-rose/80 underline"
        aria-label="Close case details"
      >
        Close
      </button>
    </div>
  );
}
