"use client";

import * as React from "react";
import { KeyRound } from "lucide-react";
import { changePasswordAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ChangePasswordForm() {
  const [state, formAction, isPending] = React.useActionState(
    changePasswordAction,
    null
  );

  const errorMessage = state && !state.ok ? state.error.message : null;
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
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          aria-invalid={Boolean(fieldErrors?.password)}
        />
        {fieldErrors?.password?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.password[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input
          id="confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Re-enter your new password"
          aria-invalid={Boolean(fieldErrors?.confirmPassword)}
        />
        {fieldErrors?.confirmPassword?.[0] ? (
          <p className="text-xs text-danger">
            {fieldErrors.confirmPassword[0]}
          </p>
        ) : null}
      </div>

      <Button type="submit" disabled={isPending} className="mt-2 w-full">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        {isPending ? "Updating password..." : "Update password & continue"}
      </Button>
    </form>
  );
}
