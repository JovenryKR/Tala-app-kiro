'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { QueueWorkspace } from '@/components/views/QueueWorkspace';

export default function CasesPage() {
  return (
    <AppShell>
      <QueueWorkspace />
    </AppShell>
  );
}
