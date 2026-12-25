'use client';

import React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/shell/AppShell';
import { useTugonStore } from '@/lib/store';
import { canViewCase, ROLE_DEFINITIONS } from '@/lib/permissions';
import { CaseWorkbench } from '@/components/work-items/CaseWorkbench';
import { EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { LockIcon } from '@/components/ui/Icons';

function CaseDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);

  if (!session) return null;

  const caseId = params?.id;
  const target = cases.find((c) => c.id === caseId);

  // Strict authorization gate — never reveal whether a restricted W6 record exists (T09)
  if (!target || !canViewCase(session.user, session.activeRole, target)) {
    const def = ROLE_DEFINITIONS[session.activeRole];
    return (
      <div className="bg-surface border border-line rounded-card shadow-subtle max-w-lg mx-auto mt-10">
        <EmptyState
          icon={<LockIcon className="w-5 h-5 text-status-red" />}
          title="Record unavailable or access denied"
          description="You do not have permission to view this record, or it does not exist within your authorized office scope. No metadata has been disclosed (T09)."
          action={
            <Button variant="primary" onClick={() => router.push(def.defaultRoute)}>
              Return to {def.workspaceTitle}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-2xs text-ink-muted flex items-center gap-1.5 no-print">
        <Link href="/cases" className="hover:text-ink">
          Cases & Queues
        </Link>
        <span>/</span>
        <span className="font-mono text-ink-secondary">{target.reference}</span>
      </nav>
      <CaseWorkbench caseItem={target} />
    </div>
  );
}

export default function CaseDetailPage() {
  return (
    <AppShell>
      <CaseDetailContent />
    </AppShell>
  );
}
