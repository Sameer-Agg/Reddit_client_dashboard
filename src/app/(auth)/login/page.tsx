import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, FileUp, ShieldCheck, Users } from "lucide-react";
import { getAuthContext } from "@/features/auth/session";
import { PublicHeader } from "@/components/layout/public-header";
import { LoginForm } from "@/features/auth/components/login-form";

const highlights = [
  {
    icon: Users,
    title: "Aged 5–11 Yr Profiles",
    desc: "Track assigned accounts & live status",
  },
  {
    icon: Clock,
    title: "24h Turnaround",
    desc: "Live post & comment progress bars",
  },
  {
    icon: FileUp,
    title: "Tasks & PDF Briefs",
    desc: "Upload ideas, PDFs & track progress",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx && ctx.profile.is_active && !ctx.profile.must_change_password) {
    redirect(ctx.profile.role === "admin" ? "/admin" : "/portal");
  }

  const params = await searchParams;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-[#fafafa]">
      <PublicHeader />

      {/* Atmospheric backdrop */}
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />
      <div
        className="pointer-events-none absolute left-1/2 top-24 h-[30rem] w-[42rem] -translate-x-1/2 rounded-full bg-[#e9372f]/12 blur-[120px]"
      />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#27272a]/50" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[48rem] w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#27272a]/25" />

      {/* Centered Login Card + Feature Strip */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center text-center">
            <span className="mb-3 inline-flex h-14 w-14 overflow-hidden rounded-full border border-[#3f3f46] bg-[#18181b] ring-2 ring-[#e9372f]/40 shadow-lg shadow-[#e9372f]/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand-logo.png"
                alt="RedditOps logo"
                className="h-full w-full scale-[1.32] object-cover"
              />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e9372f]">
              Client &amp; Agency Portal
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#fafafa]">
              Sign in to RedditOps
            </h1>
            <p className="mt-1.5 text-sm text-[#a1a1aa]">
              Enter your username or email and password to access your
              dashboard.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416]/95 p-6 shadow-2xl shadow-black/70 backdrop-blur sm:p-7">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#e9372f] to-transparent" />

            <LoginForm initialError={params.error} />

            <div className="mt-6 rounded-xl border border-[#27272a] bg-[#09090b] p-4 text-center">
              <p className="text-xs text-[#a1a1aa]">
                Don&apos;t have credentials yet?
              </p>
              <Link
                href="/order"
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#3f3f46] bg-[#18181b] px-4 py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] hover:text-[#e9372f]"
              >
                Buy an Order or Plan
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#71717a]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" aria-hidden="true" />
            Protected session · Accounts created automatically on order
          </p>
        </div>

        {/* Bottom 3-Card Feature Strip */}
        <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[#27272a] bg-[#141416]/80 p-4 backdrop-blur"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#e9372f]/25 bg-[#e9372f]/10 text-[#e9372f]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#fafafa]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#a1a1aa]">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
