'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import CategoryTabs from '@/components/CategoryTabs';
import ProcessLane from '@/components/ProcessLane';
import CaseList from '@/components/CaseList';
import { CategoryCardProps } from '@/components/CategoryCard';
import { CaseData } from '@/components/CaseRecord';
import { Step } from '@/components/ProcessLane';

// Mock data for M2 (will be replaced with real API in M3)
const MOCK_USER = {
  fullName: 'Jane Manager',
  office: 'HDMP Legal Services',
  roles: ['manager'],
};

const MOCK_CATEGORIES: CategoryCardProps[] = [
  {
    code: 'w1',
    number: 1,
    name: 'Agreements & Legal Instruments',
    icon: '📋',
    openCount: 3,
    overdueCount: 1,
    isSelected: true,
    onClick: () => {},
  },
  {
    code: 'w2',
    number: 2,
    name: 'Hospital Administrative Requests',
    icon: '🏥',
    openCount: 5,
    overdueCount: 2,
    isSelected: false,
    onClick: () => {},
  },
  {
    code: 'w3',
    number: 3,
    name: 'Authority to Engage in Private Practice',
    icon: '👨‍⚕️',
    openCount: 2,
    overdueCount: 0,
    isSelected: false,
    onClick: () => {},
  },
  {
    code: 'w4',
    number: 4,
    name: 'Communications & Correspondence',
    icon: '✉️',
    openCount: 8,
    overdueCount: 3,
    isSelected: false,
    onClick: () => {},
  },
  {
    code: 'w5',
    number: 5,
    name: 'Fact-Finding & Document Submission',
    icon: '🔍',
    openCount: 4,
    overdueCount: 1,
    isSelected: false,
    onClick: () => {},
  },
  {
    code: 'w6',
    number: 6,
    name: 'Legal Affairs & Investigations',
    icon: '🔒',
    openCount: 2,
    overdueCount: 0,
    isSelected: false,
    isRestricted: true,
    onClick: () => {},
  },
  {
    code: 'w7',
    number: 7,
    name: 'Ordinances, Resolutions & EOs',
    icon: '📜',
    openCount: 6,
    overdueCount: 0,
    isSelected: false,
    onClick: () => {},
  },
  {
    code: 'tracker',
    number: 8,
    name: 'Task Tracker',
    icon: '✅',
    openCount: 30,
    overdueCount: 6,
    isSelected: false,
    onClick: () => {},
  },
];

const MOCK_STEPS: Step[] = [
  {
    id: 'review',
    name: 'Review',
    role: 'Legal Researcher',
    targetDays: 2,
    openCount: 2,
    overdueCount: 1,
  },
  {
    id: 'prepare',
    name: 'Prepare Authority',
    role: 'Admin Head',
    targetDays: 3,
    openCount: 1,
    overdueCount: 0,
  },
  {
    id: 'endorse',
    name: 'Endorse',
    role: 'Admin Head',
    targetDays: 1,
    openCount: 0,
    overdueCount: 0,
  },
  {
    id: 'coordinate',
    name: 'Coordinate',
    role: 'Legal Counsel',
    targetDays: 5,
    openCount: 0,
    overdueCount: 0,
  },
  {
    id: 'release',
    name: 'Release',
    role: 'Manager',
    targetDays: 1,
    openCount: 0,
    overdueCount: 0,
  },
];

const MOCK_CASES: CaseData[] = [
  {
    id: 'case-001',
    reference: 'LS-2026-0001',
    letterType: '01 MOA',
    subject: 'Memorandum of Agreement with City Hospital',
    owner: 'John Researcher',
    status: 'open',
    currentStep: 'Review',
    dueDate: new Date('2026-12-23'),
    createdAt: new Date('2026-12-21'),
    timeliness: 'due-soon',
    custody: 'John Researcher (Legal)',
    destination: 'Governor\'s Office',
    history: [
      {
        date: new Date('2026-12-21T10:30:00'),
        event: 'submitted',
        actor: 'John Researcher',
      },
      {
        date: new Date('2026-12-21T11:00:00'),
        event: 'registered',
        actor: 'Alice Records',
      },
    ],
  },
  {
    id: 'case-002',
    reference: 'LS-2026-0002',
    letterType: '02 MOU',
    subject: 'Memorandum of Understanding with Provincial Health',
    owner: 'John Researcher',
    status: 'open',
    currentStep: 'Coordinate',
    dueDate: new Date('2026-12-20'),
    createdAt: new Date('2026-12-18'),
    timeliness: 'overdue',
    custody: 'Mary Counsel (Legal)',
    destination: 'Admin Office',
    history: [
      {
        date: new Date('2026-12-18T09:00:00'),
        event: 'submitted',
        actor: 'John Researcher',
      },
    ],
  },
  {
    id: 'case-003',
    reference: 'LS-2026-0003',
    letterType: '03 Affiliation Agreement',
    subject: 'Affiliation with State University Medical School',
    owner: 'John Researcher',
    status: 'closed',
    currentStep: 'Release',
    dueDate: new Date('2026-12-19'),
    createdAt: new Date('2026-12-17'),
    timeliness: 'on-time',
    custody: 'Bob Liaison (Legal)',
    destination: 'University',
    history: [
      {
        date: new Date('2026-12-17T08:00:00'),
        event: 'submitted',
        actor: 'John Researcher',
      },
      {
        date: new Date('2026-12-21T14:00:00'),
        event: 'released',
        actor: 'Jane Manager',
      },
    ],
  },
];

export default function DashboardPage(): JSX.Element {
  const [selectedCategory, setSelectedCategory] = useState<string | null>('w1');
  const [asOfDate, setAsOfDate] = useState<Date>(new Date());
  const [categories, setCategories] = useState<CategoryCardProps[]>(MOCK_CATEGORIES);

  useEffect(() => {
    // Update onClick handlers
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        onClick: () => setSelectedCategory(cat.code),
      }))
    );
  }, []);

  const handleLogout = () => {
    alert('Logout not implemented in M2 (demo)');
    // Real implementation: clear token, redirect to login
  };

  const selectedCategoryName = categories.find((c) => c.code === selectedCategory)?.name || '';

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <Header user={MOCK_USER} asOfDate={asOfDate} onLogout={handleLogout} />

      {/* Category tabs */}
      <CategoryTabs
        categories={categories}
        selectedCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
      />

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Process lane */}
        {selectedCategory && selectedCategory !== 'tracker' && (
          <ProcessLane steps={MOCK_STEPS} categoryName={selectedCategoryName} />
        )}

        {/* Case list */}
        <CaseList
          cases={MOCK_CASES}
          categoryName={selectedCategoryName}
          letterTypeFilter={undefined}
        />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white text-center py-4 text-xs mt-12">
        <p>TUGON v0.1-M2 · Legal Services Monitoring Dashboard</p>
      </footer>
    </div>
  );
}
