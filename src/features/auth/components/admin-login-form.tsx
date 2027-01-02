"use client";

import * as React from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { adminLoginAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLoginForm() {
  const [state, formAction, isPending] = React.useActionState(
    adminLoginAction,
    null
  );
  const [showPassword, setShowPassword] = React.useState(false);

  const errorMessage = state && !state.ok ? state.error.message : null;
  const fieldErrors =
    state && !state.ok ? state.error.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-email">Admin Username or Email</Label>
        <Input
          id="admin-email"
          name="email"
          type="text"
          autoComplete="username"
          required
          placeholder="admin"
          aria-invalid={Boolean(fieldErrors?.email)}
        />
        {fieldErrors?.email?.[0] ? (
          <p className="text-xs text-danger">{fieldErrors.email[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-password">Admin Password</Label>
        <div className="relative">
          <Input
            id="admin-password"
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
        className="kl-gradient-bg mt-2 h-11 w-full text-white shadow-lg shadow-[#e9372f]/20 hover:opacity-95"
      >
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        {isPending ? "Verifying..." : "Sign in to Admin"}
      </Button>
    </form>
  );
}
