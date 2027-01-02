"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  icon?: React.ReactNode;
}

interface AppShellProps {
  title: string;
  subtitle?: string;
  navItems: NavItem[];
  headerSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
  children: React.ReactNode;
}

function BrandLogo({ sizeClass = "h-10 w-10" }: { sizeClass?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 overflow-hidden rounded-full ring-2 ring-[#e9372f]/50 bg-[#18181b]",
        sizeClass
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand-logo.png"
        alt="RedditOps logo"
        className="h-full w-full scale-[1.32] object-cover"
      />
    </span>
  );
}

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-1">
      {items.map((item) => {
        const isRootItem =
          item.href === "/" || item.href === "/admin" || item.href === "/portal";
        const isActive =
          pathname === item.href ||
          (!isRootItem && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "kl-gradient-bg text-white shadow-md shadow-[#e9372f]/20"
                : "text-[#a1a1aa] hover:bg-[#1c1c20] hover:text-[#fafafa]"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Responsive workspace shell with a persistent desktop sidebar and modal mobile drawer. */
export function AppShell({
  title,
  subtitle,
  navItems,
  headerSlot,
  footerSlot,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const drawerId = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const sheetRef = React.useRef<HTMLElement>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setDrawerOpen(true);
  };

  const closeDrawer = React.useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
    setDrawerOpen(false);
  }, []);

  React.useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  return (
    <div className="flex min-h-dvh flex-1 text-foreground">
      {/* Desktop sidebar */}
      <aside className="relative hidden w-64 shrink-0 flex-col border-r border-[#27272a] bg-[#0f0f11]/95 p-4 text-[#fafafa] lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-transparent" />
        <div className="mb-6 flex items-center gap-3 px-1 pt-1">
          <BrandLogo sizeClass="h-10 w-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#fafafa]">
              {title}
            </p>
            {subtitle ? (
              <p className="mt-0.5 truncate font-mono text-[11px] text-[#a1a1aa]">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        <p className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#71717a]">
          Workspace
        </p>
        <NavLinks items={navItems} pathname={pathname} />
        <div className="mt-4 flex flex-col gap-3 border-t border-[#27272a] pt-4">
          {footerSlot}
        </div>
      </aside>

      {/* Mobile modal drawer */}
      <dialog
        ref={dialogRef}
        id={drawerId}
        aria-label="Navigation menu"
        onCancel={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
        className="nav-drawer"
      >
        <aside
          ref={sheetRef}
          className="flex h-dvh w-72 max-w-[85vw] flex-col border-r border-border bg-surface p-4 text-foreground shadow-xl"
        >
          <div className="mb-6 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo sizeClass="h-9 w-9" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                  {title}
                </p>
                {subtitle ? (
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              autoFocus
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-border text-foreground hover:bg-background cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <NavLinks items={navItems} pathname={pathname} onNavigate={closeDrawer} />
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
            {footerSlot}
          </div>
        </aside>
      </dialog>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-40 flex h-16 items-center justify-between gap-2 border-b border-[#27272a] bg-[#09090b]/85 px-3 backdrop-blur-xl sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#27272a] bg-[#141416] text-[#fafafa] hover:border-[#e9372f] cursor-pointer sm:h-10 sm:w-10 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="shrink-0 lg:hidden">
              <BrandLogo sizeClass="h-8 w-8" />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-[#fafafa]">
              {title}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-[#10b981]/25 bg-[#10b981]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#34d399] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              Live Workspace
            </span>
            <ThemeToggle />
            {headerSlot}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
