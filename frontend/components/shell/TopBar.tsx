'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import { getVisibleNotifications, ROLE_DEFINITIONS } from '@/lib/permissions';
import { RoleCode } from '@/lib/types';
import {
  BellIcon,
  ChevronDownIcon,
  HelpCircleIcon,
  LogOutIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  SlidersIcon,
} from '../ui/Icons';

function formatBreadcrumb(pathname: string): string {
  if (pathname === '/dashboard') return 'Workspace Home';
  if (pathname === '/my-work') return 'My Work';
  if (pathname === '/cases') return 'Cases & Queues';
  if (pathname.startsWith('/cases/')) return 'Case Record';
  if (pathname === '/approvals') return 'Reviews & Approvals';
  if (pathname === '/custody') return 'Routing & Custody';
  if (pathname === '/intake') return 'Intake & Receiving';
  if (pathname === '/analytics') return 'Reports & Analytics';
  if (pathname === '/admin') return 'System Administration';
  if (pathname === '/portal') return 'Request Portal';
  return 'TUGON';
}

export function TopBar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const notifications = useTugonStore((s) => s.notifications);
  const setCommandPaletteOpen = useTugonStore((s) => s.setCommandPaletteOpen);
  const setNotificationDrawerOpen = useTugonStore((s) => s.setNotificationDrawerOpen);
  const setPreferencesModalOpen = useTugonStore((s) => s.setPreferencesModalOpen);
  const setHelpModalOpen = useTugonStore((s) => s.setHelpModalOpen);
  const switchActiveRole = useTugonStore((s) => s.switchActiveRole);
  const logout = useTugonStore((s) => s.logout);

  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  if (!session) return null;

  const visibleNotifs = getVisibleNotifications(
    session.user,
    session.activeRole,
    notifications,
    cases
  ).filter((n) => !n.archived);
  const unreadCount = visibleNotifs.filter((n) => !n.read).length;

  const canCreateCase = ['records', 'legal_researcher', 'liaison', 'admin_head', 'requester'].includes(
    session.activeRole
  );
  const roleDef = ROLE_DEFINITIONS[session.activeRole];

  return (
    <header
      role="banner"
      className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur border-b border-line flex items-center justify-between gap-3 px-4 no-print"
    >
      {/* Left: mobile menu + breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <MenuIcon className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink truncate">
            {formatBreadcrumb(pathname)}
          </div>
          <div className="hidden sm:block text-2xs text-ink-muted truncate">
            {roleDef.workspaceTitle} · {session.user.officeName}
          </div>
        </div>
      </div>

      {/* Center: global search trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        aria-label="Open global search and command palette"
        className="hidden md:flex items-center gap-2 flex-1 max-w-md h-9 px-3 rounded-control bg-subtle border border-line text-xs text-ink-muted hover:border-line-strong hover:text-ink transition-colors"
      >
        <SearchIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">Search authorized records, actions, pages…</span>
        <kbd className="ml-auto px-1.5 py-0.5 text-2xs font-mono bg-surface border border-line rounded text-ink-muted">
          ⌘K
        </kbd>
      </button>

      {/* Right utilities */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search"
          className="md:hidden p-2 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <SearchIcon className="w-4 h-4" />
        </button>

        {canCreateCase && (
          <Link
            href={session.activeRole === 'requester' ? '/portal' : '/intake'}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-control bg-accent text-accent-ink hover:bg-accent-hover text-xs font-medium transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>{session.activeRole === 'requester' ? 'New request' : 'Register'}</span>
          </Link>
        )}

        {/* Role context switcher (Multi-role support) */}
        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => {
              setRoleMenuOpen((v) => !v);
              setUserMenuOpen(false);
            }}
            aria-expanded={roleMenuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-control border border-line bg-surface hover:bg-subtle text-xs font-medium text-ink transition-colors"
          >
            <span className="max-w-[110px] truncate">{roleDef.shortLabel}</span>
            {session.user.roles.length > 1 && <ChevronDownIcon className="w-3.5 h-3.5 text-ink-muted" />}
          </button>

          {roleMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 bg-elevated border border-line rounded-card shadow-popover py-1.5 z-50"
            >
              <div className="px-3 py-1.5 border-b border-line">
                <div className="text-2xs font-medium text-ink-muted">Active authority context</div>
                <div className="text-xs font-semibold text-ink mt-0.5">{roleDef.label}</div>
              </div>
              {session.user.roles.length > 1 ? (
                <div className="py-1">
                  {session.user.roles.map((r: RoleCode) => {
                    const def = ROLE_DEFINITIONS[r];
                    const isCurrent = r === session.activeRole;
                    return (
                      <button
                        key={r}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          switchActiveRole(r);
                          setRoleMenuOpen(false);
                          router.push(def.defaultRoute);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-subtle transition-colors ${
                          isCurrent ? 'text-accent font-semibold bg-accent-soft/60' : 'text-ink-secondary'
                        }`}
                      >
                        <div>{def.label}</div>
                        <div className="text-2xs text-ink-muted font-normal mt-0.5">
                          {def.workspaceTitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3 py-2 text-2xs text-ink-muted">
                  Single verified role assigned to this account.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          type="button"
          onClick={() => setNotificationDrawerOpen(true)}
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative p-2 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <BellIcon className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-status-red text-white text-[10px] font-semibold leading-4 text-center tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Help */}
        <button
          type="button"
          onClick={() => setHelpModalOpen(true)}
          aria-label="Help and keyboard shortcuts"
          title="Help & shortcuts (?)"
          className="hidden sm:flex p-2 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink transition-colors min-h-[40px] min-w-[40px] items-center justify-center"
        >
          <HelpCircleIcon className="w-4 h-4" />
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setUserMenuOpen((v) => !v);
              setRoleMenuOpen(false);
            }}
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            aria-label="User menu"
            className="flex items-center gap-2 h-9 pl-1.5 pr-2 rounded-control hover:bg-subtle transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-subtle border border-line-strong text-xs font-semibold text-ink flex items-center justify-center">
              {session.user.fullName
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <ChevronDownIcon className="w-3.5 h-3.5 text-ink-muted hidden sm:block" />
          </button>

          {userMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 bg-elevated border border-line rounded-card shadow-popover py-1.5 z-50"
            >
              <div className="px-3 py-2 border-b border-line">
                <div className="text-xs font-semibold text-ink truncate">
                  {session.user.fullName}
                </div>
                <div className="text-2xs text-ink-muted truncate">{session.user.title}</div>
                <div className="text-2xs text-accent font-medium mt-1">
                  {session.isDemoMode ? 'Demo Mode Persona' : 'Authenticated Session'}
                </div>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  setPreferencesModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                <SlidersIcon className="w-3.5 h-3.5" />
                <span>Appearance & preferences</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  setHelpModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                <HelpCircleIcon className="w-3.5 h-3.5" />
                <span>Help & keyboard shortcuts</span>
              </button>
              <div className="my-1 border-t border-line" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  logout();
                  router.push('/login');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-status-red hover:bg-status-red-bg"
              >
                <LogOutIcon className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
