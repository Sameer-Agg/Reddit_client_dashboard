"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/accounts", label: "Accounts" },
  { href: "/order", label: "Plans & Order" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [dashboardHref, setDashboardHref] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { dashboardHref?: string | null } | null) => {
        if (active && data?.dashboardHref) {
          setDashboardHref(data.dashboardHref);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#27272a] bg-[#09090b]/90 backdrop-blur-xl">
      <div className="pointer-events-none h-[2px] w-full bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-base font-bold tracking-tight text-[#fafafa]"
        >
          <span className="inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#3f3f46] bg-[#18181b] ring-1 ring-[#e9372f]/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.png"
              alt="RedditOps logo"
              className="h-full w-full scale-[1.32] object-cover"
            />
          </span>
          <span>
            RedditOps<span className="text-[#e9372f]">.</span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-[#27272a] bg-[#141416] p-1 md:flex"
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150",
                  active
                    ? "bg-[#27272a] text-[#fafafa] shadow-sm"
                    : "text-[#a1a1aa] hover:text-[#fafafa]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {dashboardHref ? (
            <Link
              href={dashboardHref}
              className="kl-gradient-bg inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white shadow-md shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
            >
              <LayoutDashboard
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
              Dashboard
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3f3f46] bg-[#18181b] px-3.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] hover:text-[#e9372f]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#a1a1aa]" aria-hidden="true" />
                Login
              </Link>
              <Link
                href="/order"
                className="kl-gradient-bg inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white shadow-md shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
              >
                Order Now <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#3f3f46] bg-[#18181b] text-[#fafafa]"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-[#27272a] bg-[#141416] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold",
                  pathname === item.href
                    ? "bg-[#27272a] text-[#fafafa]"
                    : "text-[#a1a1aa]"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#27272a] pt-3">
              {dashboardHref ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="kl-gradient-bg inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Dashboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3f3f46] bg-[#18181b] px-3.5 text-xs font-semibold text-[#fafafa]"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    Login
                  </Link>
                  <Link
                    href="/order"
                    onClick={() => setOpen(false)}
                    className="kl-gradient-bg inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white"
                  >
                    Order Now
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
