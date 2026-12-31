"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type ThemeChoice = "system" | "light" | "dark";

const STORAGE_KEY = "color-scheme";
const THEME_CHANGE_EVENT = "redditops-theme-change";

function readStoredTheme(): ThemeChoice {
  if (typeof window === "undefined") return "system";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return "system";
}

function subscribeTheme(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      const next = readStoredTheme();
      syncDocumentTheme(next);
      callback();
    }
  };
  const onSystemThemeChange = () => {
    if (readStoredTheme() !== "system") return;
    syncDocumentTheme("system");
    callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", onSystemThemeChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.matchMedia("(prefers-color-scheme: dark)").removeEventListener("change", onSystemThemeChange);
  };
}

function syncDocumentTheme(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = choice;
  document.documentElement.classList.toggle("dark", dark);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", dark ? "dark" : "light");
  }
}

function applyThemeChoice(choice: ThemeChoice) {
  syncDocumentTheme(choice);
  try {
    if (choice === "system") {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, choice);
    }
  } catch {
    // Ignore storage write errors
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/** Tri-state theme selector (System / Light / Dark) backed by <meta name="color-scheme">. */
export function ThemeToggle({
  className,
  appearance = "default",
}: {
  className?: string;
  appearance?: "default" | "sidebar";
}) {
  const choice = React.useSyncExternalStore<ThemeChoice>(
    subscribeTheme,
    readStoredTheme,
    () => "system"
  );

  const options: { value: ThemeChoice; label: string; icon: React.ReactNode }[] = [
    { value: "system", label: "System", icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center rounded-[var(--radius)] border p-1",
        appearance === "sidebar"
          ? "border-slate-700 bg-slate-900/80"
          : "border-border bg-background",
        className
      )}
    >
      {options.map((opt) => {
        const active = choice === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => applyThemeChoice(opt.value)}
            aria-pressed={active}
            className={cn(
              "inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--radius)-2px)] px-2.5 py-1.5 text-xs font-medium transition-colors",
              active
                ? appearance === "sidebar"
                  ? "bg-gradient-to-r from-[#dc2626] to-[#ea580c] text-white shadow-sm"
                  : "border border-border bg-surface text-foreground shadow-xs"
                : appearance === "sidebar"
                  ? "border border-transparent text-slate-300 hover:bg-white/10 hover:text-white"
                  : "border border-transparent text-muted hover:text-foreground"
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
