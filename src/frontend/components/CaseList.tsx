import React, { useState } from 'react';
import CaseRecord, { CaseData } from './CaseRecord';

interface CaseListProps {
  cases: CaseData[];
  categoryName: string;
  letterTypeFilter?: string;
}

/**
 * Searchable case list with inline expandable records
 * T17: Keyboard navigation and responsive layout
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
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h2 className="text-lg font-bold text-gray-900 mb-4">{categoryName} Cases</h2>

      {/* Search */}
      <div className="mb-4">
        <label htmlFor="case-search" className="block text-sm font-medium text-gray-700 mb-2">
          Search by reference, subject, or owner
        </label>
        <input
          id="case-search"
          type="text"
          placeholder="LS-2026-0001, response letter, jane..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-tugon-rose focus:border-transparent"
          aria-label="Search cases"
        />
        {filteredCases.length === 0 && (
          <p className="text-sm text-gray-600 mt-2">No cases match your search.</p>
        )}
      </div>

      {/* Case table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm" role="presentation">
          <thead>
            <tr className="border-b-2 border-gray-300 bg-gray-50">
              <th
                scope="col"
                className="px-4 py-2 text-left font-bold text-gray-900 w-24"
              >
                Reference
              </th>
              <th scope="col" className="px-4 py-2 text-left font-bold text-gray-900">
                Subject
              </th>
              <th scope="col" className="px-4 py-2 text-left font-bold text-gray-900 w-20">
                Step
              </th>
              <th scope="col" className="px-4 py-2 text-left font-bold text-gray-900 w-20">
                Status
              </th>
              <th scope="col" className="px-4 py-2 text-left font-bold text-gray-900 w-16">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredCases.map((caseData) => (
              <React.Fragment key={caseData.id}>
                <tr
                  className={`
                    border-b border-gray-200 hover:bg-gray-50 cursor-pointer
                    focus-within:bg-gray-50 focus-within:ring-2 focus-within:ring-inset focus-within:ring-tugon-rose
                  `}
                  onClick={() =>
                    setExpandedCaseId(expandedCaseId === caseData.id ? null : caseData.id)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedCaseId(expandedCaseId === caseData.id ? null : caseData.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-expanded={expandedCaseId === caseData.id}
                  aria-label={`View details for case ${caseData.reference}`}
                >
                  <td className="px-4 py-3 font-bold text-tugon-rose">{caseData.reference}</td>
                  <td className="px-4 py-3 text-gray-900 line-clamp-1">{caseData.subject}</td>
                  <td className="px-4 py-3 text-gray-700">{caseData.currentStep}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-bold px-2 py-1 rounded ${
                        caseData.timeliness === 'overdue'
                          ? 'bg-status-red/20 text-status-red'
                          : caseData.timeliness === 'due-soon'
                            ? 'bg-status-amber/20 text-status-amber'
                            : 'bg-status-green/20 text-status-green'
                      }`}
                    >
                      {caseData.timeliness === 'overdue'
                        ? '🔴'
                        : caseData.timeliness === 'due-soon'
                          ? '🟡'
                          : '🟢'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedCaseId(expandedCaseId === caseData.id ? null : caseData.id);
                      }}
                      className="text-tugon-rose hover:text-tugon-rose/80 font-semibold"
                      aria-label={
                        expandedCaseId === caseData.id
                          ? `Collapse case ${caseData.reference}`
                          : `Expand case ${caseData.reference}`
                      }
                    >
                      {expandedCaseId === caseData.id ? '▼' : '▶'}
                    </button>
                  </td>
                </tr>
                {expandedCaseId === caseData.id && (
                  <tr>
                    <td colSpan={5} className="px-0 py-0">
                      <CaseRecord
                        caseData={caseData}
                        isOpen={expandedCaseId === caseData.id}
                        onClose={() => setExpandedCaseId(null)}
                      />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Results summary */}
      <div className="mt-4 text-xs text-gray-600">
        Showing <strong>{filteredCases.length}</strong> of <strong>{cases.length}</strong> cases
      </div>
    </div>
  );
}
