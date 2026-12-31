"use client";

import * as React from "react";
import { LogIn } from "lucide-react";
import { loginAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, formAction, isPending] = React.useActionState(
    loginAction,
    null
  );

  const errorMessage =
    state && !state.ok
      ? state.error.message
      : initialError === "account_disabled"
        ? "Your account has been disabled. Contact the agency administrator."
        : null;

  const fieldErrors =
    state && !state.ok ? state.error.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
          aria-invalid={Boolean(fieldErrors?.email)}
        />
        {fieldErrors?.email?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.email[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="login-password">Password</Label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          aria-invalid={Boolean(fieldErrors?.password)}
        />
        {fieldErrors?.password?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.password[0]}</p>
        ) : null}
      </div>

      <Button type="submit" disabled={isPending} className="mt-2 w-full">
        <LogIn className="h-4 w-4" aria-hidden="true" />
        {isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
