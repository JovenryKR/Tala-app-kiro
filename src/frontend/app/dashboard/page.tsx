'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { useTugonStore } from '@/lib/store';
import { ExecutiveWorkspace } from '@/components/workspaces/ExecutiveWorkspace';
import { SupervisionWorkspace } from '@/components/workspaces/SupervisionWorkspace';
import { LegalOperationsWorkspace } from '@/components/workspaces/LegalOperationsWorkspace';
import { RecordsWorkspace } from '@/components/workspaces/RecordsWorkspace';
import { LiaisonWorkspace } from '@/components/workspaces/LiaisonWorkspace';
import { AdminWorkspace } from '@/components/workspaces/AdminWorkspace';
import { RequesterPortal } from '@/components/workspaces/RequesterPortal';

function DashboardRouter() {
  const session = useTugonStore((s) => s.session);
  if (!session) return null;

  switch (session.activeRole) {
    case 'manager':
      return <ExecutiveWorkspace />;
    case 'admin_head':
      return <SupervisionWorkspace />;
    case 'legal_counsel':
    case 'legal_researcher':
      return <LegalOperationsWorkspace />;
    case 'records':
      return <RecordsWorkspace />;
    case 'liaison':
      return <LiaisonWorkspace />;
    case 'tech_admin':
      return <AdminWorkspace />;
    case 'requester':
      return <RequesterPortal />;
    default:
      return <LegalOperationsWorkspace />;
  }
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardRouter />
    </AppShell>
  );
}
