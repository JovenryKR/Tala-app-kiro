'use client';

import React from 'react';
import { useTugonStore } from '@/lib/store';
import { canViewCase } from '@/lib/permissions';
import { Drawer } from '../ui/Drawer';
import { CaseWorkbench } from './CaseWorkbench';
import { Button } from '../ui/Button';
import Link from 'next/link';

export function CaseDetailDrawer() {
  const session = useTugonStore((s) => s.session);
  const activeDrawerCaseId = useTugonStore((s) => s.activeDrawerCaseId);
  const openCaseDrawer = useTugonStore((s) => s.openCaseDrawer);
  const cases = useTugonStore((s) => s.cases);

  if (!session || !activeDrawerCaseId) return null;

  const target = cases.find((c) => c.id === activeDrawerCaseId);
  if (!target || !canViewCase(session.user, session.activeRole, target)) {
    return null;
  }

  return (
    <Drawer
      open
      onClose={() => openCaseDrawer(null)}
      title={target.reference}
      subtitle={`${target.categoryCode} · ${target.currentStepLabel}`}
      width="2xl"
      headerActions={
        <Link
          href={`/cases/${target.id}`}
          onClick={() => openCaseDrawer(null)}
          className="text-xs font-medium text-accent hover:underline"
        >
          <Button size="sm" variant="ghost">
            Full page
          </Button>
        </Link>
      }
    >
      <CaseWorkbench caseItem={target} embedded />
    </Drawer>
  );
}
