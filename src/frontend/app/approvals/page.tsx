'use client';

import React from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { ReviewApprovalWorkspace } from '@/components/workspaces/ReviewApprovalWorkspace';

export default function ApprovalsPage() {
  return (
    <AppShell>
      <ReviewApprovalWorkspace />
    </AppShell>
  );
}
