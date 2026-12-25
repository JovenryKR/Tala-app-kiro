'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { PersonnelMyWork } from '@/components/workspaces/PersonnelMyWork';

export default function MyWorkPage() {
  return (
    <AppShell>
      <PersonnelMyWork />
    </AppShell>
  );
}
