import { requireRole } from "@/features/auth/session";
import { ResetPasswordCard } from "@/features/auth/components/reset-password-card";

export default async function ClientProfilePage() {
  const { email, profile } = await requireRole("client");
  const displayEmail =
    email && !email.endsWith("@clients.redditops.local") ? email : "—";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e9372f]">
          Account Settings
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#fafafa]">
          Profile &amp; Security
        </h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">
          Manage your account details and reset your portal password.
        </p>
      </div>

      <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#fafafa]">Account Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl border border-[#27272a] bg-[#09090b] p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
              Username / Name
            </p>
            <p className="mt-1 font-mono font-semibold text-[#fafafa]">
              {profile.name}
            </p>
          </div>
          <div className="rounded-xl border border-[#27272a] bg-[#09090b] p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
              Email
            </p>
            <p className="mt-1 font-medium text-[#fafafa]">{displayEmail}</p>
          </div>
          <div className="rounded-xl border border-[#27272a] bg-[#09090b] p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
              Company
            </p>
            <p className="mt-1 font-medium text-[#fafafa]">
              {profile.company || "—"}
            </p>
          </div>
          <div className="rounded-xl border border-[#27272a] bg-[#09090b] p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
              Telegram
            </p>
            <p className="mt-1 font-medium text-[#fafafa]">
              {profile.telegram_handle || "—"}
            </p>
          </div>
        </div>
      </div>

      <ResetPasswordCard />
    </div>
  );
}
