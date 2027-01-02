import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AdminLoginForm } from "@/features/auth/components/admin-login-form";

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-[#fafafa]">
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-[28rem] w-[38rem] -translate-x-1/2 rounded-full bg-[#e9372f]/12 blur-[120px]" />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-[#fafafa]"
        >
          <span className="inline-flex h-9 w-9 overflow-hidden rounded-full border border-[#3f3f46] bg-[#18181b] ring-1 ring-[#e9372f]/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.png"
              alt="RedditOps logo"
              className="h-full w-full scale-[1.32] object-cover"
            />
          </span>
          <span>
            RedditOps <span className="text-[#e9372f]">Admin</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272a] bg-[#141416] px-3.5 py-2 text-xs font-semibold text-[#a1a1aa] transition-colors hover:border-[#3f3f46] hover:text-[#fafafa]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to site
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e9372f]">
              Restricted Access
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#fafafa]">
              Admin Workspace
            </h1>
            <p className="mt-1.5 text-sm text-[#a1a1aa]">
              Sign in with your environment admin credentials to manage orders,
              clients, and account assignments.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416]/95 p-6 shadow-2xl shadow-black/70 backdrop-blur sm:p-7">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#e9372f] to-transparent" />
            <AdminLoginForm />
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#71717a]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" aria-hidden="true" />
            Credentials configured via server .env
          </p>
        </div>
      </main>
    </div>
  );
}
