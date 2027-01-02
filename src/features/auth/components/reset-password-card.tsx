"use client";

import * as React from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { updateMyPasswordAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetPasswordCard() {
  const [state, formAction, isPending] = React.useActionState(
    updateMyPasswordAction,
    null
  );
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showPass, setShowPass] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const errorMessage = state && !state.ok ? state.error.message : null;
  const fieldErrors =
    state && !state.ok ? state.error.fieldErrors : undefined;
  const success = Boolean(state && state.ok);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416] p-6 shadow-sm">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#e9372f] to-transparent" />
      <div className="mb-5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ed774e]">
          Security
        </span>
        <h2 className="mt-1 text-lg font-bold text-[#fafafa]">
          Reset Password
        </h2>
        <p className="mt-0.5 text-xs text-[#a1a1aa]">
          Enter your current password, then choose a new password (minimum 8
          characters).
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-4" noValidate>
        {success ? (
          <div className="flex items-center gap-2 rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3.5 py-2.5 text-sm text-[#34d399]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Password updated successfully.
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-3.5 py-2.5 text-sm text-[#f87171]"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="portal-current-password">Current Password</Label>
          <div className="relative">
            <Input
              id="portal-current-password"
              name="currentPassword"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter current password"
              className="pr-10"
              aria-invalid={Boolean(fieldErrors?.currentPassword)}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted hover:text-foreground"
            >
              {showCurrent ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors?.currentPassword?.[0] ? (
            <p className="text-xs text-[#f87171]">
              {fieldErrors.currentPassword[0]}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="portal-new-password">New Password</Label>
            <div className="relative">
              <Input
                id="portal-new-password"
                name="password"
                type={showPass ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                className="pr-10"
                aria-invalid={Boolean(fieldErrors?.password)}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted hover:text-foreground"
              >
                {showPass ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors?.password?.[0] ? (
              <p className="text-xs text-[#f87171]">
                {fieldErrors.password[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="portal-confirm-password">Confirm Password</Label>
            <div className="relative">
              <Input
                id="portal-confirm-password"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="Re-enter password"
                className="pr-10"
                aria-invalid={Boolean(fieldErrors?.confirmPassword)}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted hover:text-foreground"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors?.confirmPassword?.[0] ? (
              <p className="text-xs text-[#f87171]">
                {fieldErrors.confirmPassword[0]}
              </p>
            ) : null}
          </div>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="kl-gradient-bg w-fit px-5 text-white shadow-md shadow-[#e9372f]/20 hover:opacity-95"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {isPending ? "Updating..." : "Update Password"}
        </Button>
      </form>
    </div>
  );
}
