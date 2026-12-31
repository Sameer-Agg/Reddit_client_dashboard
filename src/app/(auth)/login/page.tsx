import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LoginForm } from "@/features/auth/components/login-form";


export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[1fr_0.92fr]">
      <section className="relative hidden overflow-hidden bg-[#141923] p-10 text-slate-100 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-36 top-20 h-[30rem] w-[30rem] rounded-full bg-[#dc2626]/15 blur-[90px]" />
        <div className="absolute -bottom-28 -left-24 h-[28rem] w-[28rem] rounded-full border border-white/[0.08]" />
        <Link href="/" className="relative inline-flex w-fit items-center gap-2.5 text-sm font-bold tracking-[-0.03em] text-white">
          <span className="inline-flex h-10 w-10 overflow-hidden rounded-full ring-2 ring-[#f97316]/60 bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand-logo.png" alt="RedditOps logo" className="h-full w-full scale-[1.32] object-cover" />
          </span>
          redditops<span className="-ml-2 text-[#f97316]">.</span>
        </Link>
        <div className="relative max-w-lg py-12">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.18em] text-[#f97316]">Welcome back</p>
          <h1 className="text-5xl font-semibold leading-[1.04] tracking-[-0.065em] xl:text-6xl text-white">The work is moving. <span className="text-[#f97316]">Pick up where you left off.</span></h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">Your campaign plan, approvals, and conversations are all waiting in one place.</p>
          <div className="mt-9 space-y-3">
            {["See what needs your attention", "Review drafts before they go live", "Keep every update in context"].map((item) => <div key={item} className="flex items-center gap-2.5 text-sm text-slate-200"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#dc2626]/20 text-[#f97316]"><Check className="h-3 w-3" aria-hidden="true" /></span>{item}</div>)}
          </div>
        </div>
        <div className="relative flex items-center justify-between text-xs text-slate-400"><span>Clear updates. Thoughtful work.</span><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Private by design</span></div>
      </section>

      <section className="flex min-h-dvh flex-col px-5 py-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold lg:hidden">
            <span className="inline-flex h-9 w-9 overflow-hidden rounded-full ring-2 ring-primary/60 bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand-logo.png" alt="RedditOps logo" className="h-full w-full scale-[1.32] object-cover" />
            </span>
            redditops<span className="-ml-2 text-primary">.</span>
          </Link>
          <Link href="/" className="hidden items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground lg:inline-flex"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home</Link>
          <ThemeToggle />
        </header>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[27rem]">
            <div className="mb-7">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#f8dfd6] text-[#a43f33] dark:bg-[#543c3c] dark:text-[#ef8b64]"><ArrowUpRight className="h-5 w-5" aria-hidden="true" /></div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c64537]">Your workspace</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.055em]">Sign in to continue</h2>
              <p className="mt-2 text-sm leading-6 text-[#5c7180] dark:text-[#aec1cd]">Use the email and password shared by your agency. Your account gives you access to the client portal or admin workspace.</p>
            </div>
            <div className="rounded-2xl border border-[#d6e2e9] bg-white p-5 shadow-[0_20px_60px_-40px_rgba(31,41,27,0.3)] sm:p-7 dark:border-[#345064] dark:bg-[#1d3444]">
              <LoginForm initialError={params.error} />
              <div className="mt-5 border-t border-[#e5edf2] pt-4 dark:border-[#345064]"><p className="text-center text-xs leading-5 text-[#788e9c]">Need access or having trouble signing in? Contact your agency administrator.</p></div>
            </div>
            <p className="mt-6 text-center text-xs text-[#788e9c]">No public sign-up · Accounts are managed by your agency</p>
          </div>
        </div>
        <footer className="flex items-center justify-between gap-3 text-[11px] text-[#788e9c]"><span>© RedditOps</span><span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Secure sign in</span></footer>
      </section>
    </main>
  );
}
