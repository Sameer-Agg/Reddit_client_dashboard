"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { consumePasswordResetLinkAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

export function ResetPasswordTokenForm({ token }: { token: string }) {
  const [state, action, pending] = React.useActionState(
    consumePasswordResetLinkAction,
    null
  );
  const [showPass, setShowPass] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  if (state?.ok) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-[#10b981]/30 bg-[#10b981]/10 text-[#10b981]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          Password Updated!
        </h2>
        <p className="text-xs text-muted">
          Your password has been changed and this one-time link has expired. You
          can now sign in with your new password.
        </p>
        <Link
          href="/login"
          className="kl-gradient-bg inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white shadow-md shadow-[#e9372f]/20 hover:opacity-95"
        >
          Go to Login
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />

      {state && !state.ok ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
        >
          {state.error.message}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="reset-token-pass"
          className="text-xs font-semibold text-foreground"
        >
          New Password
        </label>
        <div className="relative">
          <input
            id="reset-token-pass"
            name="password"
            type={showPass ? "text" : "password"}
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="h-10 w-full rounded-lg border border-border bg-background pr-10 pl-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            aria-label={showPass ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted hover:text-foreground"
          >
            {showPass ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reset-token-confirm"
          className="text-xs font-semibold text-foreground"
        >
          Confirm New Password
        </label>
        <div className="relative">
          <input
            id="reset-token-confirm"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            required
            minLength={8}
            placeholder="Re-enter password"
            className="h-10 w-full rounded-lg border border-border bg-background pr-10 pl-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted hover:text-foreground"
          >
            {showConfirm ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        <KeyRound className="mr-1.5 h-4 w-4" />
        {pending ? "Updating Password..." : "Set New Password"}
      </Button>
    </form>
  );
}
