'use client';

import React, { useState } from 'react';
import CaseRecord, { CaseData } from './CaseRecord';
import { TimelinessBadge } from './ui/Badge';

interface CaseListProps {
  cases: CaseData[];
  categoryName: string;
  letterTypeFilter?: string;
}

/**
 * Legacy-compatible accessible CaseList (remediated: proper table semantics + text+icon status badges).
 */
export default function CaseList({
  cases,
  categoryName,
  letterTypeFilter,
}: CaseListProps): JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);

  const filteredCases = cases.filter((c) => {
    const matchesSearch =
      c.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.owner.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !letterTypeFilter || c.letterType === letterTypeFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="bg-surface rounded-card border border-line p-4 shadow-subtle">
      <h2 className="text-sm font-semibold text-ink mb-3">{categoryName} Cases</h2>

      <div className="mb-4">
        <label htmlFor="case-search" className="block text-xs font-medium text-ink-secondary mb-1.5">
          Search by reference, subject, or owner
        </label>
        <input
          id="case-search"
          type="text"
          placeholder="LS-2026-0001, response letter, john..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full h-9 px-3 border border-line-strong rounded-control bg-surface text-xs text-ink focus:border-accent focus:outline-none"
        />
        {filteredCases.length === 0 && (
          <p className="text-xs text-ink-muted mt-2">No cases match your search.</p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <caption className="sr-only">{categoryName} cases table</caption>
          <thead>
            <tr className="border-b border-line bg-subtle/60">
              <th scope="col" className="px-3 py-2 text-left font-semibold text-ink-muted">Reference</th>
              <th scope="col" className="px-3 py-2 text-left font-semibold text-ink-muted">Subject</th>
              <th scope="col" className="px-3 py-2 text-left font-semibold text-ink-muted">Step</th>
              <th scope="col" className="px-3 py-2 text-left font-semibold text-ink-muted">Timeliness</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold text-ink-muted">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filteredCases.map((caseData) => {
              const isOpen = expandedCaseId === caseData.id;
              return (
                <React.Fragment key={caseData.id}>
                  <tr className="hover:bg-subtle/40 transition-colors">
                    <td className="px-3 py-2.5 font-mono font-semibold text-accent tabular-nums">
                      {caseData.reference}
                    </td>
                    <td className="px-3 py-2.5 text-ink">{caseData.subject}</td>
                    <td className="px-3 py-2.5 text-ink-secondary">{caseData.currentStep}</td>
                    <td className="px-3 py-2.5">
                      <TimelinessBadge timeliness={caseData.timeliness} compact />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setExpandedCaseId(isOpen ? null : caseData.id)}
                        className="text-accent font-medium hover:underline px-2 py-1"
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? 'Collapse' : 'Expand'} case ${caseData.reference}`}
                      >
                        {isOpen ? 'Hide' : 'View'}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={5} className="p-0">
                        <CaseRecord
                          caseData={caseData}
                          isOpen={isOpen}
                          onClose={() => setExpandedCaseId(null)}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 text-2xs text-ink-muted tabular-nums">
        Showing <strong>{filteredCases.length}</strong> of <strong>{cases.length}</strong> cases
      </div>
    </div>
  );
}
