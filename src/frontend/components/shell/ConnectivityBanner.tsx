'use client';

import React from 'react';
import { useTugonStore } from '@/lib/store';
import { WifiOffIcon, AlertTriangleIcon } from '../ui/Icons';

export function ConnectivityBanner() {
  const isOnline = useTugonStore((s) => s.isOnline);
  const session = useTugonStore((s) => s.session);

  if (isOnline && !session?.isDemoMode) return null;

  return (
    <div className="flex flex-col no-print">
      {!isOnline && (
        <div
          role="alert"
          className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-status-red-bg text-status-red border-b border-status-red-border"
        >
          <WifiOffIcon className="w-3.5 h-3.5 shrink-0" />
          <span>
            Offline mode detected. Displaying cached workspace data. Authoritative actions (signing, official numbering, custody receipts) require connectivity.
          </span>
        </div>
      )}
      {session?.isDemoMode && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 px-4 py-1.5 text-2xs font-medium bg-status-amber-bg text-status-amber border-b border-status-amber-border"
        >
          <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
          <span>
            Local Demo Mode — operating on synthetic HDMP records (not connected to live PostgreSQL server). Do not enter confidential data.
          </span>
        </div>
      )}
    </div>
  );
}
