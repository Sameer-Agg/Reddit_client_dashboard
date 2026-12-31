"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Subscribes to Supabase Realtime changes on one or more public tables and
 * refreshes the current Server Component tree. RLS still restricts which rows
 * the browser receives, so clients only refresh for their own project data.
 */
export function RealtimeRefresh({
  channelName,
  tables,
}: {
  channelName: string;
  /** Comma-separated public table names, e.g. "deliverables,deliverable_events". */
  tables: string;
}) {
  const router = useRouter();

  React.useEffect(() => {
    const tableList = tables
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (tableList.length === 0) return;

    const supabase = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 350);
    };

    const channel = supabase.channel(channelName);
    for (const table of tableList) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        scheduleRefresh
      );
    }
    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [channelName, tables, router]);

  return null;
}
