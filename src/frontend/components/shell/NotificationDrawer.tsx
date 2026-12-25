'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTugonStore } from '@/lib/store';
import { getVisibleNotifications } from '@/lib/permissions';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { AlertTriangleIcon, BellIcon, LockIcon } from '../ui/Icons';

export function NotificationDrawer() {
  const router = useRouter();
  const open = useTugonStore((s) => s.notificationDrawerOpen);
  const setOpen = useTugonStore((s) => s.setNotificationDrawerOpen);
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const notifications = useTugonStore((s) => s.notifications);
  const markRead = useTugonStore((s) => s.markNotificationRead);
  const markAllRead = useTugonStore((s) => s.markAllNotificationsRead);
  const archiveNotification = useTugonStore((s) => s.archiveNotification);

  const [filter, setFilter] = useState<'all' | 'unread' | 'mandatory'>('all');

  if (!session) return null;

  const visible = getVisibleNotifications(
    session.user,
    session.activeRole,
    notifications,
    cases
  ).filter((n) => !n.archived);

  const filtered = visible.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'mandatory') return n.isMandatory;
    return true;
  });

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title="Notification Center"
      subtitle="Permission-filtered operational notices & mandatory escalations"
      width="md"
      headerActions={
        <Button variant="ghost" size="sm" onClick={markAllRead}>
          Mark all read
        </Button>
      }
    >
      <div className="p-4 border-b border-line flex items-center gap-1.5">
        {(
          [
            { id: 'all', label: `All (${visible.length})` },
            { id: 'unread', label: `Unread (${visible.filter((n) => !n.read).length})` },
            { id: 'mandatory', label: `Mandatory (${visible.filter((n) => n.isMandatory).length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-control text-xs font-medium transition-colors ${
              filter === tab.id
                ? 'bg-accent-soft text-accent border border-accent-border'
                : 'text-ink-secondary hover:bg-subtle border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="px-4 py-2 bg-subtle/40 border-b border-line flex items-center gap-2 text-2xs text-ink-muted">
        <LockIcon className="w-3.5 h-3.5 shrink-0" />
        <span>Mandatory institutional escalations cannot be muted or archived.</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BellIcon className="w-5 h-5" />}
          title="No notifications in this view"
          description="Operational assignments, review requests, and deadline alerts will appear here."
        />
      ) : (
        <ul className="divide-y divide-line">
          {filtered.map((item) => (
            <li
              key={item.id}
              className={`p-4 transition-colors ${item.read ? 'bg-surface' : 'bg-accent-soft/25'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.isMandatory && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-status-red-bg border border-status-red-border text-status-red text-2xs font-medium">
                      <AlertTriangleIcon className="w-3 h-3" />
                      Mandatory
                    </span>
                  )}
                  <span className="text-2xs text-ink-muted capitalize">{item.type}</span>
                </div>
                {!item.read && (
                  <span
                    className="w-2 h-2 rounded-full bg-accent shrink-0 mt-1"
                    aria-label="Unread"
                  />
                )}
              </div>
              <h3 className="text-xs font-semibold text-ink mt-1.5">{item.title}</h3>
              <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{item.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {item.actionRoute && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      markRead(item.id);
                      setOpen(false);
                      router.push(item.actionRoute!);
                    }}
                  >
                    {item.actionLabel || 'Open record'}
                  </Button>
                )}
                {!item.read && (
                  <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                    Mark read
                  </Button>
                )}
                {!item.isMandatory && (
                  <Button size="sm" variant="ghost" onClick={() => archiveNotification(item.id)}>
                    Archive
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
