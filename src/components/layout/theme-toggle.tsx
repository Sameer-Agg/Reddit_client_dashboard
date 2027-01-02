"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type ThemeMode = "light" | "dark";

const STORAGE_KEY = "color-scheme";
const THEME_CHANGE_EVENT = "redditops-theme-change";

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // Ignore storage access errors
  }
  return "light";
}

function syncDocumentTheme(mode: ThemeMode) {
  const isLight = mode === "light";
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.classList.toggle("light", isLight);
  root.classList.toggle("dark", !isLight);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", isLight ? "light" : "dark");
  }
}

function subscribeTheme(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      syncDocumentTheme(readStoredTheme());
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function applyThemeMode(mode: ThemeMode) {
  syncDocumentTheme(mode);
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage write errors
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const mode = React.useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    readStoredTheme,
    () => "light"
  );

  const isLight = mode === "light";
  const nextMode: ThemeMode = isLight ? "dark" : "light";

  return (
    <button
      type="button"
      onClick={() => applyThemeMode(nextMode)}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      title={isLight ? "Switch to dark theme" : "Switch to light theme"}
      className={cn(
        "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:text-primary",
        className
      )}
    >
      {isLight ? (
        <Moon className="h-4 w-4 text-muted" aria-hidden="true" />
      ) : (
        <Sun className="h-4 w-4 text-[#e2ba8e]" aria-hidden="true" />
      )}
      {showLabel ? <span>{isLight ? "Dark" : "Light"}</span> : null}
    </button>
  );
}
