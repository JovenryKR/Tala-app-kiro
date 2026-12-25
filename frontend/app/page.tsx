'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import { ROLE_DEFINITIONS } from '@/lib/permissions';

export default function HomePage() {
  const router = useRouter();
  const hydrated = useTugonStore((s) => s.hydrated);
  const hydrate = useTugonStore((s) => s.hydrate);
  const session = useTugonStore((s) => s.session);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    if (session) {
      router.replace(ROLE_DEFINITIONS[session.activeRole].defaultRoute);
    } else {
      router.replace('/login');
    }
  }, [hydrated, session, router]);

  return (
    <main id="main-content" className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <div className="w-9 h-9 rounded-md bg-accent text-accent-ink font-bold flex items-center justify-center mx-auto">
          T
        </div>
        <p className="text-xs text-ink-muted">Opening TUGON…</p>
      </div>
    </main>
  );
}
