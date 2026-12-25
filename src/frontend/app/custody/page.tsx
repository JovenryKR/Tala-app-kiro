'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { LiaisonWorkspace } from '@/components/workspaces/LiaisonWorkspace';

export default function CustodyPage() {
  return (
    <AppShell>
      <LiaisonWorkspace />
    </AppShell>
  );
}
