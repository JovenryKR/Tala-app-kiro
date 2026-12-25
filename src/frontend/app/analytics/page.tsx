'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { useTugonStore } from '@/lib/store';
import { getCategoryCounts, getVisibleCases } from '@/lib/permissions';
import { CATEGORIES } from '@/lib/mockData';
import { buildAuthorizedCsv, buildAuthorizedJson, triggerFileDownload } from '@/lib/export';
import { Card, CardHeader, StatTile } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { WorkloadView } from '@/components/views/WorkloadView';
import { DownloadIcon } from '@/components/ui/Icons';

function AnalyticsContent() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const pushToast = useTugonStore((s) => s.pushToast);

  if (!session) return null;

  const visible = getVisibleCases(session.user, session.activeRole, cases);
  const counts = getCategoryCounts(session.user, session.activeRole, cases);
  const open = visible.filter((c) => c.status === 'open' || c.status === 'escalated');
  const overdue = open.filter((c) => c.timeliness === 'overdue');
  const closed = visible.filter((c) => c.status === 'closed');
  const completionRate =
    visible.length > 0 ? Math.round((closed.length / visible.length) * 100) : 0;
  const overdueRate =
    open.length > 0 ? Math.round((overdue.length / open.length) * 100) : 0;
  const maxTotal = Math.max(...CATEGORIES.map((c) => counts[c.code].total), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Reports & Institutional Analytics
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Every metric reflects only your authorized office scope (W6 membership-filtered before aggregation).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<DownloadIcon className="w-3.5 h-3.5" />}
            onClick={() => {
              const out = buildAuthorizedCsv(session.user, session.activeRole, cases);
              triggerFileDownload(out.filename, out.content, 'text/csv;charset=utf-8');
              pushToast({ tone: 'success', title: `Exported ${out.recordCount} rows (CSV)` });
            }}
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const out = buildAuthorizedJson(session.user, session.activeRole, cases);
              triggerFileDownload(out.filename, out.content, 'application/json');
              pushToast({ tone: 'success', title: `Exported ${out.recordCount} rows (JSON)` });
            }}
          >
            Export JSON
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Total authorized records"
          value={visible.length}
          definition="Count of all cases visible to the active user within HDMP Legal Services."
          scope="Current dataset"
        />
        <StatTile
          label="Active open caseload"
          value={open.length}
          tone="accent"
          definition="Cases with status Open or Escalated."
          scope="Authorized scope"
        />
        <StatTile
          label="Overdue share"
          value={`${overdueRate}%`}
          tone={overdueRate > 15 ? 'overdue' : 'duesoon'}
          definition="Percentage of open/escalated matters past their computed working-day target date."
          scope="Open matters"
        />
        <StatTile
          label="Completion rate"
          value={`${completionRate}%`}
          tone="ontime"
          definition="Closed cases divided by total visible cases in current baseline."
          scope="Authorized baseline"
        />
      </div>

      <Card>
        <CardHeader
          title="Volume by service category (W1–W7)"
          subtitle="Unauthorized W6 counts are excluded prior to rendering (T09, T20)"
        />
        <div className="p-4 space-y-3">
          {CATEGORIES.filter((cat) =>
            session.activeRole === 'liaison' ? cat.code !== 'W6' : true
          ).map((cat) => {
            const stat = counts[cat.code];
            const widthPct = (stat.total / maxTotal) * 100;
            return (
              <div key={cat.code} className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                <div className="sm:w-56 shrink-0 flex items-center gap-2">
                  <span className="font-mono font-semibold text-accent w-7">{cat.code}</span>
                  <span className="text-ink truncate">{cat.shortName}</span>
                </div>
                <div className="flex-1 h-4 bg-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <div className="sm:w-36 shrink-0 sm:text-right text-2xs text-ink-muted tabular-nums">
                  <strong className="text-ink">{stat.total}</strong> total · {stat.open} open
                  {stat.overdue > 0 ? ` · ${stat.overdue} overdue` : ''}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <WorkloadView cases={visible} />
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsContent />
    </AppShell>
  );
}
