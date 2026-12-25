'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import {
  getNavigationForRole,
  getVisibleCases,
  getVisibleTransmittals,
} from '@/lib/permissions';
import {
  ArrowRightIcon,
  FolderIcon,
  LockIcon,
  SearchIcon,
  TruckIcon,
  XIcon,
} from '../ui/Icons';

export function CommandPalette() {
  const router = useRouter();
  const open = useTugonStore((s) => s.commandPaletteOpen);
  const setOpen = useTugonStore((s) => s.setCommandPaletteOpen);
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const transmittals = useTugonStore((s) => s.transmittals);
  const setPreferencesModalOpen = useTugonStore((s) => s.setPreferencesModalOpen);
  const setHelpModalOpen = useTugonStore((s) => s.setHelpModalOpen);

  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    if (!session) return { nav: [], cases: [], transmittals: [] };
    const q = query.trim().toLowerCase();

    const nav = getNavigationForRole(session.activeRole).filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.section.toLowerCase().includes(q)
    );

    // Strictly permission-filtered before search (T09, Ruling 3.1)
    const visibleCases = getVisibleCases(session.user, session.activeRole, cases).filter(
      (c) =>
        !q ||
        c.reference.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.assigneeName.toLowerCase().includes(q) ||
        c.categoryCode.toLowerCase().includes(q)
    );

    const visibleTransmittals = getVisibleTransmittals(
      session.user,
      session.activeRole,
      transmittals,
      cases
    ).filter(
      (tr) =>
        !q ||
        tr.reference.toLowerCase().includes(q) ||
        tr.destinationOffice.toLowerCase().includes(q) ||
        (!tr.isMaskedForPrivacy && tr.caseReference?.toLowerCase().includes(q))
    );

    return {
      nav: nav.slice(0, 5),
      cases: visibleCases.slice(0, 6),
      transmittals: visibleTransmittals.slice(0, 4),
    };
  }, [session, query, cases, transmittals]);

  if (!open || !session) return null;

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/45 backdrop-blur-[1px]"
      role="presentation"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global search and command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-elevated border border-line rounded-card shadow-popover overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-line">
          <SearchIcon className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search authorized cases, transmittals, or navigate…"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="p-1 rounded hover:bg-subtle text-ink-muted"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {results.cases.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-2xs font-medium text-ink-muted">
                Authorized cases
              </div>
              {results.cases.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-control text-left hover:bg-subtle transition-colors"
                >
                  {c.categoryCode === 'W6' ? (
                    <LockIcon className="w-4 h-4 text-status-restricted shrink-0" />
                  ) : (
                    <FolderIcon className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                  <span className="font-mono text-xs font-medium text-accent shrink-0 tabular-nums">
                    {c.reference}
                  </span>
                  <span className="text-xs text-ink truncate flex-1">{c.subject}</span>
                  <span className="text-2xs text-ink-muted shrink-0">{c.categoryCode}</span>
                </button>
              ))}
            </div>
          )}

          {results.transmittals.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-2xs font-medium text-ink-muted">
                Transmittals
              </div>
              {results.transmittals.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => navigate('/custody')}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-control text-left hover:bg-subtle transition-colors"
                >
                  <TruckIcon className="w-4 h-4 text-ink-muted shrink-0" />
                  <span className="font-mono text-xs font-medium text-ink shrink-0 tabular-nums">
                    {tr.reference}
                  </span>
                  <span className="text-xs text-ink-secondary truncate flex-1">
                    {tr.destinationOffice}
                    {tr.isMaskedForPrivacy ? ' — Sealed envelope' : ''}
                  </span>
                  <span className="text-2xs text-ink-muted shrink-0 capitalize">
                    {tr.status.replace('_', ' ')}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.nav.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-2xs font-medium text-ink-muted">
                Go to workspace
              </div>
              {results.nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-control text-left text-xs text-ink hover:bg-subtle transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5 text-ink-muted" />
                </button>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-line">
            <div className="px-2.5 py-1 text-2xs font-medium text-ink-muted">
              Preferences & help
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPreferencesModalOpen(true);
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-control text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <span>Switch theme, accent color, or density</span>
              <ArrowRightIcon className="w-3.5 h-3.5 text-ink-muted" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setHelpModalOpen(true);
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-control text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <span>Open keyboard shortcuts & help</span>
              <ArrowRightIcon className="w-3.5 h-3.5 text-ink-muted" />
            </button>
          </div>

          {results.cases.length === 0 &&
            results.transmittals.length === 0 &&
            results.nav.length === 0 && (
              <div className="py-8 text-center text-xs text-ink-muted">
                No authorized records match &ldquo;{query}&rdquo;.
              </div>
            )}
        </div>

        <div className="px-4 py-2 border-t border-line bg-subtle/40 text-2xs text-ink-muted flex items-center justify-between">
          <span>Results strictly filtered by your active role permissions.</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
