'use client';

import React, { useMemo, useState } from 'react';
import { useTugonStore } from '@/lib/store';
import { getCategoryCounts, getVisibleCases } from '@/lib/permissions';
import { CATEGORIES, DEMO_PERSONAS } from '@/lib/mockData';
import { CaseStatus, CategoryCode, Timeliness, ViewMode, WorkflowStepCode } from '@/lib/types';
import { buildAuthorizedCsv, buildAuthorizedJson, triggerFileDownload } from '@/lib/export';
import ProcessLane from '../ProcessLane';
import { DataTableView } from './DataTableView';
import { KanbanBoardView } from './KanbanBoardView';
import { CalendarView } from './CalendarView';
import { WorkloadView } from './WorkloadView';
import { CaseDetailDrawer } from '../work-items/CaseDetailDrawer';
import { Button } from '../ui/Button';
import {
  CalendarIcon,
  ColumnsIcon,
  DownloadIcon,
  ListIcon,
  LockIcon,
  SearchIcon,
  UsersIcon,
} from '../ui/Icons';

const ALL_COLUMNS = [
  { id: 'reference', label: 'Reference' },
  { id: 'subject', label: 'Subject' },
  { id: 'category', label: 'Service' },
  { id: 'step', label: 'Step' },
  { id: 'assignee', label: 'Assignee' },
  { id: 'due', label: 'Due Date' },
  { id: 'status', label: 'Status' },
  { id: 'timeliness', label: 'Timeliness' },
];

export function QueueWorkspace({
  initialCategory = 'ALL',
  initialTimeliness = 'ALL',
}: {
  initialCategory?: CategoryCode | 'ALL';
  initialTimeliness?: Timeliness | 'ALL';
}) {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const savedViews = useTugonStore((s) => s.savedViews);
  const saveCustomView = useTugonStore((s) => s.saveCustomView);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);
  const bulkAcknowledge = useTugonStore((s) => s.bulkAcknowledge);
  const bulkReassign = useTugonStore((s) => s.bulkReassign);
  const experience = useTugonStore((s) => s.preferences.experience);
  const pushToast = useTugonStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [categoryFilter, setCategoryFilter] = useState<CategoryCode | 'ALL'>(initialCategory);
  const [statusFilter, setStatusFilter] = useState<CaseStatus | 'ALL'>('ALL');
  const [timelinessFilter, setTimelinessFilter] = useState<Timeliness | 'ALL'>(initialTimeliness);
  const [stepFilter, setStepFilter] = useState<WorkflowStepCode | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'reference' | 'dueDateTarget' | 'priority' | 'status'>('dueDateTarget');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(ALL_COLUMNS.map((c) => c.id));
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);

  const visibleCases = useMemo(() => {
    if (!session) return [];
    return getVisibleCases(session.user, session.activeRole, cases);
  }, [session, cases]);

  const counts = useMemo(() => {
    if (!session) return null;
    return getCategoryCounts(session.user, session.activeRole, cases);
  }, [session, cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = visibleCases.filter((c) => {
      if (categoryFilter !== 'ALL' && c.categoryCode !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (timelinessFilter !== 'ALL' && c.timeliness !== timelinessFilter) return false;
      if (stepFilter !== 'ALL' && c.currentStepCode !== stepFilter) return false;
      if (
        q &&
        !c.reference.toLowerCase().includes(q) &&
        !c.subject.toLowerCase().includes(q) &&
        !c.assigneeName.toLowerCase().includes(q) &&
        !c.ownerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const prioRank = { urgent: 0, high: 1, normal: 2, low: 3 };
    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'reference') cmp = a.reference.localeCompare(b.reference);
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'priority') cmp = prioRank[a.priority] - prioRank[b.priority];
      else cmp = new Date(a.dueDateTarget).getTime() - new Date(b.dueDateTarget).getTime();
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [visibleCases, categoryFilter, statusFilter, timelinessFilter, stepFilter, search, sortKey, sortDir]);

  if (!session || !counts) return null;

  const isLiaison = session.activeRole === 'liaison';
  const displayedCategories = CATEGORIES.filter((cat) =>
    isLiaison ? cat.code !== 'W6' : true
  );

  const toggleSort = (key: 'reference' | 'dueDateTarget' | 'priority' | 'status') => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const applySavedView = (id: string) => {
    const view = savedViews.find((v) => v.id === id);
    if (!view) return;
    setCategoryFilter(view.filters.category || 'ALL');
    setStatusFilter(view.filters.status || 'ALL');
    setTimelinessFilter(view.filters.timeliness || 'ALL');
    setSearch(view.filters.search || '');
    setViewMode(view.viewMode);
  };

  const handleExportCsv = () => {
    const { filename, content, recordCount } = buildAuthorizedCsv(
      session.user,
      session.activeRole,
      cases
    );
    triggerFileDownload(filename, content, 'text/csv;charset=utf-8');
    pushToast({
      tone: 'success',
      title: 'Exported authorized CSV',
      description: `${recordCount} permission-filtered records downloaded.`,
    });
  };

  const handleExportJson = () => {
    const { filename, content, recordCount } = buildAuthorizedJson(
      session.user,
      session.activeRole,
      cases
    );
    triggerFileDownload(filename, content, 'application/json');
    pushToast({
      tone: 'success',
      title: 'Exported authorized JSON',
      description: `${recordCount} permission-filtered records downloaded.`,
    });
  };

  const canBulkReassign = ['manager', 'admin_head'].includes(session.activeRole);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Cases & Operational Queues
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Showing {filteredCases.length} of {visibleCases.length} authorized matters (all views share one live source of truth).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" leftIcon={<DownloadIcon className="w-3.5 h-3.5" />} onClick={handleExportCsv}>
            CSV
          </Button>
          {experience === 'advanced' && (
            <Button size="sm" variant="ghost" onClick={handleExportJson}>
              JSON
            </Button>
          )}
        </div>
      </div>

      {/* Category strip (W1-W7, W6 hidden for Liaison per Ruling 3.1) */}
      <div
        role="tablist"
        aria-label="Service categories"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === 'ALL'}
          onClick={() => setCategoryFilter('ALL')}
          className={`shrink-0 px-3 py-2 rounded-control border text-left transition-colors min-w-[110px] ${
            categoryFilter === 'ALL'
              ? 'bg-accent text-accent-ink border-accent'
              : 'bg-surface text-ink border-line hover:bg-subtle'
          }`}
        >
          <div className="text-2xs font-medium opacity-85">All services</div>
          <div className="text-base font-semibold tabular-nums mt-0.5">
            {visibleCases.filter((c) => c.status === 'open' || c.status === 'escalated').length}{' '}
            <span className="text-2xs font-normal opacity-80">open</span>
          </div>
        </button>

        {displayedCategories.map((cat) => {
          const stat = counts[cat.code];
          const selected = categoryFilter === cat.code;
          return (
            <button
              key={cat.code}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setCategoryFilter(cat.code)}
              className={`shrink-0 px-3 py-2 rounded-control border text-left transition-colors min-w-[138px] ${
                selected
                  ? 'bg-accent text-accent-ink border-accent'
                  : 'bg-surface text-ink border-line hover:bg-subtle'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-2xs font-semibold">{cat.code}</span>
                {cat.isRestricted && (
                  <LockIcon className={`w-3 h-3 ${selected ? 'text-accent-ink' : 'text-status-restricted'}`} />
                )}
              </div>
              <div className="text-2xs truncate opacity-85">{cat.shortName}</div>
              <div className="text-xs font-semibold tabular-nums mt-1 flex items-center gap-2">
                <span>{stat.open} open</span>
                {stat.overdue > 0 && (
                  <span className={selected ? 'underline' : 'text-status-red'}>
                    {stat.overdue} overdue
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Process lane with clickable step filtering */}
      <ProcessLane
        cases={
          categoryFilter === 'ALL'
            ? visibleCases
            : visibleCases.filter((c) => c.categoryCode === categoryFilter)
        }
        categoryName={
          categoryFilter === 'ALL'
            ? 'All authorized services'
            : CATEGORIES.find((c) => c.code === categoryFilter)?.name || categoryFilter
        }
        activeStepFilter={stepFilter}
        onStepSelect={setStepFilter}
      />

      {/* Saved views, filters & view switcher toolbar */}
      <div className="bg-surface border border-line rounded-card p-3 shadow-subtle space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <SearchIcon className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by reference, subject, owner…"
              aria-label="Filter cases"
              className="w-full h-9 pl-8 pr-3 rounded-control border border-line bg-subtle/40 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          {/* View switcher */}
          <div className="flex items-center gap-1 bg-subtle p-1 rounded-control border border-line">
            {(
              [
                { id: 'table', label: 'Table', icon: <ListIcon className="w-3.5 h-3.5" /> },
                { id: 'board', label: 'Board', icon: <ColumnsIcon className="w-3.5 h-3.5" /> },
                { id: 'calendar', label: 'Calendar', icon: <CalendarIcon className="w-3.5 h-3.5" /> },
                { id: 'workload', label: 'Workload', icon: <UsersIcon className="w-3.5 h-3.5" /> },
              ] as Array<{ id: ViewMode; label: string; icon: React.ReactNode }>
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                aria-pressed={viewMode === v.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  viewMode === v.id
                    ? 'bg-surface text-ink shadow-subtle'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {v.icon}
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter facets & saved views */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CaseStatus | 'ALL')}
            className="h-8 px-2.5 rounded-control border border-line bg-surface text-xs text-ink-secondary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="open">Open</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </select>

          <select
            aria-label="Filter by timeliness"
            value={timelinessFilter}
            onChange={(e) => setTimelinessFilter(e.target.value as Timeliness | 'ALL')}
            className="h-8 px-2.5 rounded-control border border-line bg-surface text-xs text-ink-secondary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All timelines</option>
            <option value="overdue">Overdue</option>
            <option value="due-soon">Due soon</option>
            <option value="on-time">On time</option>
          </select>

          {experience === 'advanced' && (
            <>
              <div className="h-4 w-px bg-line mx-1 hidden sm:block" />
              {savedViews.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => applySavedView(v.id)}
                  className="px-2.5 py-1 rounded-full border border-line bg-subtle/50 hover:bg-subtle text-2xs font-medium text-ink-secondary"
                >
                  {v.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  saveCustomView({
                    name: `${categoryFilter} · ${timelinessFilter}`,
                    scope: 'personal',
                    filters: {
                      category: categoryFilter,
                      status: statusFilter,
                      timeliness: timelinessFilter,
                      search,
                    },
                    viewMode,
                    visibleColumns,
                  })
                }
                className="px-2.5 py-1 rounded-full border border-dashed border-accent text-2xs font-medium text-accent hover:bg-accent-soft/40"
              >
                + Save view
              </button>

              {viewMode === 'table' && (
                <div className="relative ml-auto">
                  <button
                    type="button"
                    onClick={() => setColumnMenuOpen((v) => !v)}
                    className="h-8 px-2.5 rounded-control border border-line bg-surface text-xs text-ink-secondary hover:bg-subtle"
                  >
                    Columns
                  </button>
                  {columnMenuOpen && (
                    <div className="absolute right-0 mt-1 w-44 bg-elevated border border-line rounded-card shadow-popover p-2 z-20 space-y-1">
                      {ALL_COLUMNS.map((col) => (
                        <label
                          key={col.id}
                          className="flex items-center gap-2 px-2 py-1 text-xs text-ink-secondary hover:bg-subtle rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={visibleColumns.includes(col.id)}
                            onChange={() =>
                              setVisibleColumns((prev) =>
                                prev.includes(col.id)
                                  ? prev.filter((id) => id !== col.id)
                                  : [...prev, col.id]
                              )
                            }
                            className="rounded accent-[var(--accent-primary)]"
                          />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Bulk action bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-control bg-accent-soft border border-accent-border text-xs">
            <span className="font-semibold text-accent tabular-nums">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  bulkAcknowledge(selectedIds);
                  setSelectedIds([]);
                }}
              >
                Acknowledge selected
              </Button>
              {canBulkReassign && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const target = DEMO_PERSONAS.find((p) => p.id === 'user-researcher')!;
                    bulkReassign(selectedIds, target);
                    setSelectedIds([]);
                  }}
                >
                  Reassign to John Reyes
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* View rendering */}
      {viewMode === 'table' && (
        <DataTableView
          cases={filteredCases}
          selectedIds={selectedIds}
          onToggleSelect={(id) =>
            setSelectedIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
            )
          }
          onToggleSelectAll={() => {
            const allSelected =
              filteredCases.length > 0 && filteredCases.every((c) => selectedIds.includes(c.id));
            setSelectedIds(allSelected ? [] : filteredCases.map((c) => c.id));
          }}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={toggleSort}
          visibleColumns={visibleColumns}
          onOpenCase={(id) => openCaseDrawer(id)}
        />
      )}

      {viewMode === 'board' && (
        <KanbanBoardView
          cases={filteredCases}
          onOpenCase={(id) => openCaseDrawer(id)}
        />
      )}

      {viewMode === 'calendar' && (
        <CalendarView
          cases={filteredCases}
          onOpenCase={(id) => openCaseDrawer(id)}
        />
      )}

      {viewMode === 'workload' && (
        <WorkloadView
          cases={filteredCases}
          onSelectAssignee={(name) => {
            setSearch(name);
            setViewMode('table');
          }}
        />
      )}

      <CaseDetailDrawer />
    </div>
  );
}
