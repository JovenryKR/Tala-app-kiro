'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { RequesterPortal } from '@/components/workspaces/RequesterPortal';

export default function PortalPage() {
  return (
    <AppShell>
      <RequesterPortal />
    </AppShell>
  );
}
