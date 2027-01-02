"use client";

import * as React from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { loginAction } from "@/features/auth/actions";
import type { ActionResult } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, setState] = React.useState<
    ActionResult<{ redirectTo: string }> | null
  >(null);
  const [isPending, setIsPending] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const errorMessage =
    state && !state.ok
      ? state.error.message
      : initialError === "account_disabled"
        ? "Your account has been disabled. Contact the agency administrator."
        : null;

  const fieldErrors =
    state && !state.ok ? state.error.fieldErrors : undefined;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsPending(true);
    setState(null);
    try {
      const formData = new FormData(e.currentTarget);
      const res = await loginAction(null, formData);
      if (res) {
        setState(res);
      }
    } catch (err) {
      // Next.js redirect() throws a special NEXT_REDIRECT error; rethrow it so navigation completes
      if (
        err instanceof Error &&
        (err.message === "NEXT_REDIRECT" ||
          (err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT"))
      ) {
        throw err;
      }
      setState({
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not sign in right now. Please try again.",
        },
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="login-email">Username or Email</Label>
        <Input
          id="login-email"
          name="email"
          type="text"
          autoComplete="username"
          required
          placeholder="your_username or you@company.com"
          aria-invalid={Boolean(fieldErrors?.email)}
        />
        {fieldErrors?.email?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.email[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">Password</Label>
          <a
            href="https://t.me/ZenWolfSupport"
            target="_blank"
            rel="noopener noreferrer"
            title="Message @ZenWolfSupport on Telegram to reset your password"
            className="text-[11px] font-medium text-[#ed774e] hover:underline"
          >
            Forgot password?
          </a>
        </div>
        <div className="relative">
          <Input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="pr-10"
            aria-invalid={Boolean(fieldErrors?.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {fieldErrors?.password?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.password[0]}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="mt-2 h-11 w-full bg-[#e9372f] text-white shadow-md shadow-[#e9372f]/20 hover:bg-[#d1382e]"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        {isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
