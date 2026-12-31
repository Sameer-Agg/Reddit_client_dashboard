"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";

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
        "inline-flex shrink-0 overflow-hidden rounded-full ring-2 ring-[#f97316]/60 bg-[#1e293b]",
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
                ? "bg-gradient-to-r from-[#dc2626] to-[#ea580c] text-white shadow-sm"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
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
    <div className="flex min-h-dvh flex-1 bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#141923] p-4 text-slate-100 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-1">
          <BrandLogo sizeClass="h-10 w-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-white">
              {title}
            </p>
            {subtitle ? (
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          Workspace
        </p>
        <NavLinks items={navItems} pathname={pathname} />
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-800 pt-4">
          <ThemeToggle appearance="sidebar" />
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
          className="flex h-dvh w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-[#141923] p-4 text-slate-100 shadow-xl"
        >
          <div className="mb-6 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo sizeClass="h-9 w-9" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-white">
                  {title}
                </p>
                {subtitle ? (
                  <p className="mt-0.5 truncate text-xs text-slate-400">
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
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-slate-700 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <NavLinks items={navItems} pathname={pathname} onNavigate={closeDrawer} />
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-800 pt-4">
            <ThemeToggle appearance="sidebar" />
            {footerSlot}
          </div>
        </aside>
      </dialog>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-40 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-border text-foreground hover:bg-background cursor-pointer lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="lg:hidden">
              <BrandLogo sizeClass="h-8 w-8" />
            </span>
            <span className="text-sm font-semibold">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-medium text-muted sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-success" />
              Workspace active
            </span>
            {headerSlot}
            <span className="lg:hidden">
              <ThemeToggle />
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
