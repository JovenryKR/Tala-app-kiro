'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import { getNavigationForRole, getVisibleCases, ROLE_DEFINITIONS } from '@/lib/permissions';
import {
  ActivityIcon,
  BarChartIcon,
  CalendarIcon,
  CheckSquareIcon,
  FolderIcon,
  HomeIcon,
  InboxIcon,
  LayersIcon,
  LockIcon,
  PanelLeftIcon,
  PlusIcon,
  SettingsIcon,
  ShieldIcon,
  StarIcon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from '../ui/Icons';

function NavIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'home': return <HomeIcon className={className} />;
    case 'checkSquare': return <CheckSquareIcon className={className} />;
    case 'inbox': return <InboxIcon className={className} />;
    case 'calendar': return <CalendarIcon className={className} />;
    case 'layers': return <LayersIcon className={className} />;
    case 'folder': return <FolderIcon className={className} />;
    case 'shield': return <ShieldIcon className={className} />;
    case 'truck': return <TruckIcon className={className} />;
    case 'plus': return <PlusIcon className={className} />;
    case 'barChart': return <BarChartIcon className={className} />;
    case 'users': return <UsersIcon className={className} />;
    case 'settings': return <SettingsIcon className={className} />;
    case 'activity': return <ActivityIcon className={className} />;
    default: return <FolderIcon className={className} />;
  }
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const favoriteCaseIds = useTugonStore((s) => s.favoriteCaseIds);
  const recentCaseIds = useTugonStore((s) => s.recentCaseIds);
  const collapsed = useTugonStore((s) => s.preferences.sidebarCollapsed);
  const updatePreferences = useTugonStore((s) => s.updatePreferences);

  if (!session) return null;

  const navItems = getNavigationForRole(session.activeRole);
  const visibleCases = getVisibleCases(session.user, session.activeRole, cases);
  const visibleMap = new Map(visibleCases.map((c) => [c.id, c]));

  const favorites = favoriteCaseIds
    .map((id) => visibleMap.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const recents = recentCaseIds
    .map((id) => visibleMap.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 4);

  const sections: Array<'Personal' | 'Operations' | 'Management' | 'Administration'> = [
    'Personal',
    'Operations',
    'Management',
    'Administration',
  ];

  const roleDef = ROLE_DEFINITIONS[session.activeRole];

  const content = (
    <div className="flex flex-col h-full bg-surface border-r border-line select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-3.5 h-14 border-b border-line shrink-0">
        <Link
          href={roleDef.defaultRoute}
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0"
        >
          <span className="w-7 h-7 rounded-md bg-accent text-accent-ink flex items-center justify-center font-bold text-sm shrink-0">
            T
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-ink leading-none">
                TUGON
              </div>
              <div className="text-2xs text-ink-muted truncate mt-0.5">
                {session.user.officeName}
              </div>
            </div>
          )}
        </Link>

        {/* Mobile close */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-control text-ink-muted hover:text-ink hover:bg-subtle"
        >
          <XIcon className="w-4 h-4" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={() => updatePreferences({ sidebarCollapsed: !collapsed })}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 rounded-control text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
        >
          <PanelLeftIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Active role context indicator */}
      {!collapsed && (
        <div className="px-3.5 py-2.5 border-b border-line bg-subtle/40">
          <div className="text-2xs text-ink-muted">Active workspace</div>
          <div className="text-xs font-semibold text-ink truncate mt-0.5">
            {roleDef.workspaceTitle}
          </div>
          {session.user.delegatedFrom && (
            <div className="text-2xs text-status-amber mt-0.5 truncate">
              Delegated from {session.user.delegatedFrom.userName}
            </div>
          )}
        </div>
      )}

      {/* Navigation groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {sections.map((section) => {
          const items = navItems.filter((i) => i.section === section);
          if (items.length === 0) return null;
          return (
            <div key={section}>
              {!collapsed && (
                <div className="px-2.5 mb-1 text-2xs font-medium text-ink-muted">
                  {section}
                </div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-control text-sm font-medium transition-colors min-h-[40px] lg:min-h-[36px] ${
                          active
                            ? 'bg-accent-soft text-accent border border-accent-border/60'
                            : 'text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent'
                        } ${collapsed ? 'justify-center px-0' : ''}`}
                      >
                        <NavIcon name={item.iconName} className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {/* Favorites (permission-filtered) */}
        {!collapsed && favorites.length > 0 && (
          <div className="pt-2 border-t border-line">
            <div className="px-2.5 mb-1 flex items-center gap-1.5 text-2xs font-medium text-ink-muted">
              <StarIcon className="w-3 h-3" />
              <span>Pinned</span>
            </div>
            <ul className="space-y-0.5">
              {favorites.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/cases/${c.id}`}
                    onClick={onCloseMobile}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-control text-xs text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                  >
                    {c.categoryCode === 'W6' && (
                      <LockIcon className="w-3 h-3 text-status-restricted shrink-0" />
                    )}
                    <span className="font-mono text-2xs text-ink-muted shrink-0 tabular-nums">
                      {c.reference}
                    </span>
                    <span className="truncate">{c.subject}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recently accessed (permission-filtered) */}
        {!collapsed && recents.length > 0 && (
          <div className="pt-2 border-t border-line">
            <div className="px-2.5 mb-1 text-2xs font-medium text-ink-muted">Recent</div>
            <ul className="space-y-0.5">
              {recents.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/cases/${c.id}`}
                    onClick={onCloseMobile}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-control text-xs text-ink-muted hover:bg-subtle hover:text-ink transition-colors"
                  >
                    <span className="font-mono text-2xs shrink-0 tabular-nums">{c.reference}</span>
                    <span className="truncate">{c.subject}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* Footer note */}
      {!collapsed && (
        <div className="px-3.5 py-2.5 border-t border-line text-2xs text-ink-muted">
          TUGON v0.2 · Authority-verified UI
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-150 no-print ${
          collapsed ? 'w-[60px]' : 'w-[244px]'
        }`}
      >
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/40 no-print"
          role="presentation"
          onClick={onCloseMobile}
        >
          <div
            className="w-[272px] max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </div>
        </div>
      )}
    </>
  );
}
