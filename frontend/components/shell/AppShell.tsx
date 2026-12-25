'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import { canAccessRoute, ROLE_DEFINITIONS } from '@/lib/permissions';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ConnectivityBanner } from './ConnectivityBanner';
import { CommandPalette } from './CommandPalette';
import { NotificationDrawer } from './NotificationDrawer';
import { PreferencesModal } from './PreferencesModal';
import { HelpModal } from './HelpModal';
import { EmptyState } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { LockIcon } from '../ui/Icons';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useTugonStore((s) => s.hydrated);
  const hydrate = useTugonStore((s) => s.hydrate);
  const session = useTugonStore((s) => s.session);
  const setOnline = useTugonStore((s) => s.setOnline);
  const setCommandPaletteOpen = useTugonStore((s) => s.setCommandPaletteOpen);
  const helpModalOpen = useTugonStore((s) => s.helpModalOpen);
  const setHelpModalOpen = useTugonStore((s) => s.setHelpModalOpen);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOnline]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if (
        e.key === '?' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        setHelpModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandPaletteOpen, setHelpModalOpen]);

  useEffect(() => {
    if (hydrated && !session) {
      router.replace('/login');
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-md bg-accent text-accent-ink font-bold flex items-center justify-center mx-auto">
            T
          </div>
          <p className="text-xs text-ink-muted">Loading authorized workspace…</p>
        </div>
      </div>
    );
  }

  const routeAllowed = canAccessRoute(session.activeRole, pathname);
  const roleDef = ROLE_DEFINITIONS[session.activeRole];

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <ConnectivityBanner />
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main id="main-content" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {routeAllowed ? (
            children
          ) : (
            <div className="bg-surface border border-line rounded-card shadow-subtle max-w-lg mx-auto mt-12">
              <EmptyState
                icon={<LockIcon className="w-5 h-5 text-status-red" />}
                title="Access restricted"
                description={`Your active role (${roleDef.label}) is not authorized to open this module. No restricted record metadata has been loaded.`}
                action={
                  <Button
                    variant="primary"
                    onClick={() => router.push(roleDef.defaultRoute)}
                  >
                    Return to {roleDef.workspaceTitle}
                  </Button>
                }
              />
            </div>
          )}
        </main>
      </div>

      <CommandPalette />
      <NotificationDrawer />
      <PreferencesModal />
      <HelpModal open={helpModalOpen} onClose={() => setHelpModalOpen(false)} />
    </div>
  );
}
