"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import type { NotificationRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function NotificationsList({
  items,
  unreadCount,
}: {
  items: NotificationRow[];
  unreadCount: number;
}) {
  const [busy, setBusy] = React.useState(false);

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="text-sm text-muted">
            Updates on drafts, published links, and project messages.
          </p>
        </div>

        {unreadCount > 0 ? (
          <Button
            variant="outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await markAllNotificationsReadAction();
              setBusy(false);
            }}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all read ({unreadCount})
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity Feed</CardTitle>
          <CardDescription>
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <Bell className="h-8 w-8 text-muted" aria-hidden="true" />
              <p className="text-sm font-medium">All caught up</p>
              <p className="text-xs text-muted">
                You have no notifications yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3.5"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      {!n.read_at ? (
                        <Badge variant="primary">Unread</Badge>
                      ) : null}
                    </div>
                    {n.body ? (
                      <p className="text-xs text-muted">{n.body}</p>
                    ) : null}
                    <span
                      suppressHydrationWarning
                      className="text-[11px] text-muted"
                    >
                      {new Date(n.created_at).toLocaleString("en-US")}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {n.link ? (
                      <Link
                        href={n.link}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Open
                      </Link>
                    ) : null}
                    {!n.read_at ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationReadAction(n.id)}
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
