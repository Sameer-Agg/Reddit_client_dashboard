import Link from "next/link";
import { AlertTriangle, Send } from "lucide-react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashResetToken, isResetTokenValid } from "@/features/auth/reset-tokens";
import { PublicHeader } from "@/components/layout/public-header";
import { ResetPasswordTokenForm } from "@/features/auth/components/reset-password-token-form";

export const dynamic = "force-dynamic";

export default async function ResetPasswordWithTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = createSupabaseAdminClient();
  const tokenHash = hashResetToken(token);

  const { data: row } = await admin
    .from("password_reset_tokens")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", tokenHash)
    .maybeSingle<{
      id: string;
      user_id: string;
      expires_at: string;
      used_at: string | null;
    }>();

  const valid = isResetTokenValid(row);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-foreground">
      <PublicHeader />
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl sm:p-7">
          <div className="mb-5 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
              One-Time Reset Link
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
              Reset Your Password
            </h1>
          </div>

          {valid ? (
            <ResetPasswordTokenForm token={token} />
          ) : (
            <div className="space-y-4 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-danger/30 bg-danger/10 text-danger">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">
                Link Expired or Already Used
              </h2>
              <p className="text-xs leading-5 text-muted">
                This one-time password reset link is no longer valid. Message
                our support team on Telegram to get a fresh one-time reset link.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <a
                  href="https://t.me/ZenWolfSupport"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kl-gradient-bg inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Message @ZenWolfSupport
                </a>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-primary"
                >
                  Back to Login
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
