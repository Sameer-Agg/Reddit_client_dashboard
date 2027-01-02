"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [pendingFromRoute, setPendingFromRoute] = React.useState<string | null>(
    null
  );

  const loading = pendingFromRoute !== null && pendingFromRoute === routeKey;

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const current = `${window.location.pathname}${window.location.search}`;
        const next = `${url.pathname}${url.search}`;
        if (current !== next) {
          setPendingFromRoute(routeKey);
        }
      } catch {
        // Ignore invalid URLs
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [routeKey]);

  // Safety timeout so loader never gets stuck if a route cancels
  React.useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setPendingFromRoute(null), 12_000);
    return () => clearTimeout(t);
  }, [loading]);

  if (!loading) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-primary/20"
      >
        <div className="kl-gradient-bg h-full w-1/2 animate-[nav-progress_1s_ease-in-out_infinite]" />
      </div>
      <div
        role="status"
        aria-label="Loading page"
        className="pointer-events-none fixed right-4 bottom-4 z-[100] inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground shadow-lg"
      >
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading...
      </div>
    </>
  );
}

export function NavigationProgress() {
  return (
    <React.Suspense fallback={null}>
      <NavigationProgressInner />
    </React.Suspense>
  );
}
