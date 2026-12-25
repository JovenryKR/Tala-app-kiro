'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { CaseIntakeForm } from '@/components/forms/CaseIntakeForm';

export default function IntakePage() {
  return (
    <AppShell>
      <CaseIntakeForm />
    </AppShell>
  );
}
