'use client';

import React, { useState } from 'react';
import { Bell, CheckCheck, ShieldAlert, Sparkles } from 'lucide-react';
import { Locale, StudioNotification } from '@/types/studio';

interface MailboxWorkspaceProps {
  locale: Locale;
  notifications: StudioNotification[];
  onUpdateNotifications: (next: StudioNotification[]) => void;
}

export function MailboxWorkspace({
  locale,
  notifications,
  onUpdateNotifications,
}: MailboxWorkspaceProps) {
  const isAr = locale === 'ar';
  const [filter, setFilter] = useState<'all' | StudioNotification['category']>('all');

  const filtered = notifications.filter((n) =>
    filter === 'all' ? true : n.category === filter
  );

  const markAllRead = () => {
    onUpdateNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const toggleRead = (id: string) => {
    onUpdateNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  return (
    <main className="mx-auto w-full max-w-4xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'صندوق الإشعارات' : 'Mailbox & Notifications'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted">
            {isAr
              ? 'إشعارات المراجعة والتعلم والأمان وإعلانات المنصة (بدون مراسلة مباشرة بين المستخدمين).'
              : 'Platform notifications for moderation decisions, learning updates, community activity, and security alerts.'}
          </p>
        </div>

        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border studio-border studio-surface px-3.5 py-2 text-xs font-medium hover:border-[#C59B43]"
        >
          <CheckCheck className="h-3.5 w-3.5 text-[#355E4B]" />
          <span>{isAr ? 'تحديد الكل كمقروء' : 'Mark All Read'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'moderation', 'learning', 'community', 'security', 'system'] as const).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                filter === cat
                  ? 'bg-[#1C221E] text-[#FAF7F0]'
                  : 'border studio-border studio-surface studio-text-muted'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border studio-border studio-surface p-10 text-center text-xs studio-text-muted">
            <Bell className="mx-auto h-8 w-8 mb-2 opacity-50" />
            {isAr ? 'لا توجد إشعارات في هذا التصنيف.' : 'No notifications in this category.'}
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => toggleRead(n.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                n.read
                  ? 'studio-border studio-surface opacity-75'
                  : 'border-[#C59B43] studio-surface shadow-2xs'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {n.category === 'security' ? (
                    <ShieldAlert className="h-4 w-4 text-[#B84A39]" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-[#C59B43]" />
                  )}
                  <span className="font-serif text-sm font-semibold">
                    {n.title}
                  </span>
                </div>
                <span className="rounded-full studio-surface-muted border studio-border px-2 py-0.5 text-[10px] uppercase">
                  {n.category}
                </span>
              </div>
              <p className="mt-1.5 text-xs studio-text-muted">{n.body}</p>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
