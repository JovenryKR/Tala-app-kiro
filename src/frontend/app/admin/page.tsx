'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { AdminWorkspace } from '@/components/workspaces/AdminWorkspace';

export default function AdminPage() {
  return (
    <AppShell>
      <AdminWorkspace />
    </AppShell>
  );
}
