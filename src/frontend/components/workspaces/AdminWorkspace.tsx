'use client';

import React, { useState } from 'react';
import { useTugonStore } from '@/lib/store';
import { DEMO_PERSONAS, PH_HOLIDAYS_2026 } from '@/lib/mockData';
import { ROLE_DEFINITIONS } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';
import { RoleBadge } from '../ui/Badge';
import { DownloadIcon, LockIcon, ShieldIcon } from '../ui/Icons';
import { buildAuthorizedJson, triggerFileDownload } from '@/lib/export';

type AdminTab = 'personnel' | 'config' | 'calendars' | 'health';

/**
 * System Administration Workspace (Tech Admin & Records config approval)
 * Strictly separated from confidential operational case records.
 */
export function AdminWorkspace() {
  const session = useTugonStore((s) => s.session);
  const configRevisions = useTugonStore((s) => s.configRevisions);
  const publishConfig = useTugonStore((s) => s.publishConfigRevision);
  const rollbackConfig = useTugonStore((s) => s.rollbackConfigRevision);
  const cases = useTugonStore((s) => s.cases);
  const pushToast = useTugonStore((s) => s.pushToast);

  const [tab, setTab] = useState<AdminTab>('config');
  const [confirmPublishId, setConfirmPublishId] = useState<string | null>(null);

  if (!session) return null;

  const isTechAdmin = session.activeRole === 'tech_admin';
  const activeRevision = configRevisions.find((r) => r.status === 'active');

  const handleSystemExport = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      exportedBy: `${session.user.fullName} (${session.activeRole})`,
      note: isTechAdmin
        ? 'Configuration & audit metadata export (confidential case content excluded for tech_admin).'
        : 'Authorized institutional export.',
      configRevisions,
      holidays2026: PH_HOLIDAYS_2026,
      ...(isTechAdmin ? {} : { caseCount: buildAuthorizedJson(session.user, session.activeRole, cases).recordCount }),
    };
    triggerFileDownload(
      `tugon-system-config-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      'application/json'
    );
    pushToast({ tone: 'success', title: 'System configuration exported' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            System Administration
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Versioned configuration, personnel & delegations, holiday calendars, and system health. Confidential case content is isolated.
          </p>
        </div>
        <Button size="sm" variant="secondary" leftIcon={<DownloadIcon className="w-3.5 h-3.5" />} onClick={handleSystemExport}>
          Export config JSON
        </Button>
      </div>

      {isTechAdmin && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-card border border-status-restricted-border bg-status-restricted-bg text-xs text-status-restricted">
          <LockIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Separation of privilege active: Technical Administrators manage configuration, roles, and health metrics without access to confidential W1–W7 or W6 case records.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Active config version" value={activeRevision?.version || '—'} tone="accent" />
        <StatTile label="Configured accounts" value={DEMO_PERSONAS.length} />
        <StatTile label="PH holidays (2026)" value={Object.keys(PH_HOLIDAYS_2026).length} />
        <StatTile label="API health target" value="p95 < 2s" helper="Per D06 demo baseline" tone="ontime" />
      </div>

      <div className="flex border-b border-line overflow-x-auto">
        {(
          [
            { id: 'config', label: 'Workflows & Config Revisions' },
            { id: 'personnel', label: 'Personnel & Delegations' },
            { id: 'calendars', label: 'Deadline & Holiday Policy' },
            { id: 'health', label: 'Audit & System Health' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap ${
              tab === t.id
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'config' && (
        <div className="space-y-3">
          {configRevisions.map((rev) => (
            <Card key={rev.id} className="p-4 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">{rev.version}</span>
                    <span className="text-sm font-semibold text-ink">{rev.title}</span>
                    <span
                      className={`text-2xs px-2 py-0.5 rounded border capitalize font-medium ${
                        rev.status === 'active'
                          ? 'bg-status-green-bg border-status-green-border text-status-green'
                          : rev.status === 'draft'
                            ? 'bg-status-amber-bg border-status-amber-border text-status-amber'
                            : 'bg-subtle border-line text-ink-muted'
                      }`}
                    >
                      {rev.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary mt-1">{rev.summary}</p>
                  <p className="text-2xs text-ink-muted mt-0.5">
                    Effective {rev.effectiveDate} · Published by {rev.publishedBy}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {rev.status === 'draft' && (
                    <Button size="sm" variant="primary" onClick={() => setConfirmPublishId(rev.id)}>
                      Preview & publish
                    </Button>
                  )}
                  {rev.status === 'superseded' && (
                    <Button size="sm" variant="secondary" onClick={() => rollbackConfig(rev.id)}>
                      Rollback to version
                    </Button>
                  )}
                </div>
              </div>
              <ul className="list-disc pl-5 text-2xs text-ink-muted space-y-0.5">
                {rev.impactNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {tab === 'personnel' && (
        <Card>
          <CardHeader title="Configured personnel & role grants" subtitle="Expiry dates enforced dynamically on every request" />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-subtle/60 border-b border-line">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left text-2xs font-semibold text-ink-muted">Name</th>
                  <th scope="col" className="px-4 py-2.5 text-left text-2xs font-semibold text-ink-muted">Username</th>
                  <th scope="col" className="px-4 py-2.5 text-left text-2xs font-semibold text-ink-muted">Roles</th>
                  <th scope="col" className="px-4 py-2.5 text-left text-2xs font-semibold text-ink-muted">Delegation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DEMO_PERSONAS.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-ink">{p.fullName}</td>
                    <td className="px-4 py-3 font-mono text-2xs text-ink-secondary">{p.username}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.roles.map((r) => (
                          <RoleBadge key={r} label={ROLE_DEFINITIONS[r].shortLabel} />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-2xs text-ink-muted">
                      {p.delegatedFrom
                        ? `From ${p.delegatedFrom.userName} until ${p.delegatedFrom.expiresAt.slice(0, 10)}`
                        : 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'calendars' && (
        <Card>
          <CardHeader
            title="Philippine Holiday Calendar (2026)"
            subtitle="Used by server-side deadline calculator — Decision D02 pending approval"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 p-4">
            {Object.entries(PH_HOLIDAYS_2026).map(([date, name]) => (
              <div key={date} className="flex items-center justify-between gap-2 p-2.5 rounded-control border border-line bg-subtle/40 text-xs">
                <span className="text-ink truncate">{name}</span>
                <span className="font-mono text-2xs text-ink-muted shrink-0 tabular-nums">{date}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'health' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <ShieldIcon className="w-4 h-4 text-status-green" />
              Security & Demo Controls (D05)
            </div>
            <p className="text-ink-secondary">Session timeout: 2 hours (demo default)</p>
            <p className="text-ink-secondary">Upload limit: 50 MB/file, 500 MB/case (demo default)</p>
            <p className="text-ink-secondary">Retention policy: 7 years (pending PICTP approval)</p>
          </Card>
          <Card className="p-4 space-y-2 text-xs">
            <div className="font-semibold text-ink">Backup & Recovery Baseline (D06)</div>
            <p className="text-ink-secondary">Target RPO: 1 hour · Target RTO: 2 hours</p>
            <p className="text-ink-secondary">Storage driver: Local filesystem (pluggable S3 interface)</p>
            <p className="text-ink-secondary">Audit trail: Append-only PostgreSQL event tables</p>
          </Card>
        </div>
      )}

      {confirmPublishId && (
        <ConfirmDialog
          open
          onClose={() => setConfirmPublishId(null)}
          onConfirm={() => {
            publishConfig(confirmPublishId);
            setConfirmPublishId(null);
          }}
          title="Publish configuration revision"
          description="Confirm publication of this versioned configuration draft."
          consequences={[
            'Only newly registered cases will use this configuration.',
            'All in-flight cases remain pinned to their creation version (T19).',
            'Previous active version remains available for rollback.',
          ]}
          confirmLabel="Publish revision"
        />
      )}
    </div>
  );
}
