'use client';

import React from 'react';
import { useTugonStore } from '@/lib/store';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  XIcon,
} from '../ui/Icons';

export function ToastContainer() {
  const toasts = useTugonStore((s) => s.toasts);
  const dismissToast = useTugonStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] no-print"
      aria-live="polite"
      aria-label="System notifications"
    >
      {toasts.map((toast) => {
        const classes =
          toast.tone === 'error'
            ? 'border-status-red-border bg-status-red-bg text-status-red'
            : toast.tone === 'warning'
              ? 'border-status-amber-border bg-status-amber-bg text-status-amber'
              : toast.tone === 'success'
                ? 'border-status-green-border bg-status-green-bg text-status-green'
                : 'border-line-strong bg-elevated text-ink';

        const icon =
          toast.tone === 'error' || toast.tone === 'warning' ? (
            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          ) : toast.tone === 'success' ? (
            <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <ClockIcon className="w-4 h-4 shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2.5 px-3.5 py-3 rounded-card border shadow-popover ${classes}`}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="text-2xs opacity-90 mt-0.5 text-ink-secondary">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:bg-black/10 transition-colors"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
