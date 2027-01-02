"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  clearAllNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import type { NotificationRow } from "@/types/database";

export function RealtimeNotificationToaster({
  userId,
  initialUnreadCount = 0,
  initialNotifications = [],
  notificationsHref,
}: {
  userId: string;
  initialUnreadCount?: number;
  initialNotifications?: NotificationRow[];
  notificationsHref: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(initialUnreadCount);
  const [items, setItems] = React.useState<NotificationRow[]>(
    initialNotifications ?? []
  );
  const [toasts, setToasts] = React.useState<NotificationRow[]>([]);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`user-notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const notif = payload.new as NotificationRow;
          setUnreadCount((c) => c + 1);
          setItems((prev) => [notif, ...prev].slice(0, 10));
          setToasts((prev) => [notif, ...prev].slice(0, 3));
          setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== notif.id));
          }, 7000);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const handleMarkRead = async (id: string) => {
    setItems((prev) =>
      prev.map((n) =>
        n.id === id && !n.read_at
          ? { ...n, read_at: new Date().toISOString() }
          : n
      )
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    await markNotificationReadAction(id);
  };

  const handleMarkAllRead = async () => {
    const now = new Date().toISOString();
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    setUnreadCount(0);
    await markAllNotificationsReadAction();
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-border bg-background text-foreground hover:bg-surface"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>

        {open ? (
          <div
            role="dialog"
            aria-label="Recent notifications"
            className="absolute right-0 top-11 z-50 w-80 max-w-[90vw] rounded-[var(--radius)] border border-border bg-surface shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
              <span className="text-xs font-semibold text-foreground">
                Notifications ({unreadCount} unread)
              </span>
              <div className="flex items-center gap-2.5">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Read all
                  </button>
                ) : null}
                {items.length > 0 ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setItems([]);
                      setUnreadCount(0);
                      await clearAllNotificationsAction();
                    }}
                    className="cursor-pointer text-[11px] font-medium text-muted hover:text-danger hover:underline"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
            </div>

            <div className="max-h-80 divide-y divide-border overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-muted">
                  No notifications yet.
                </p>
              ) : (
                items.map((n) => (
                  <div
                    key={n.id}
                    className={`flex flex-col gap-1 px-3.5 py-2.5 text-xs ${
                      !n.read_at ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {n.title}
                      </span>
                      {!n.read_at ? (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="shrink-0 cursor-pointer text-[11px] text-primary hover:underline"
                        >
                          Read
                        </button>
                      ) : null}
                    </div>
                    {n.body ? (
                      <p className="line-clamp-2 text-muted">{n.body}</p>
                    ) : null}
                    {n.link ? (
                      <Link
                        href={n.link}
                        onClick={() => {
                          setOpen(false);
                        }}
                        className="w-fit text-[11px] font-medium text-primary hover:underline"
                      >
                        Open →
                      </Link>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-border px-3.5 py-2 text-right">
              <Link
                href={notificationsHref}
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[90vw] flex-col gap-2"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-start justify-between gap-3 rounded-[var(--radius)] border border-primary/40 bg-surface p-3.5 text-sm shadow-lg"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">{t.title}</p>
                {t.body ? (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                    {t.body}
                  </p>
                ) : null}
                {t.link ? (
                  <Link
                    href={t.link}
                    onClick={() =>
                      setToasts((prev) => prev.filter((x) => x.id !== t.id))
                    }
                    className="mt-1.5 inline-block text-xs font-medium text-primary hover:underline"
                  >
                    View update →
                  </Link>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() =>
                  setToasts((prev) => prev.filter((x) => x.id !== t.id))
                }
                className="cursor-pointer text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
