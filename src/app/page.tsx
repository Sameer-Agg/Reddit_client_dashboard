import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Check,
  CheckCheck,
  CircleDot,
  FileText,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const workflow = [
  {
    number: "01",
    title: "Get aligned",
    description: "Your team scopes the work, audience, and publishing plan together.",
    icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
  },
  {
    number: "02",
    title: "Review every draft",
    description: "See what is ready, leave feedback, and approve before anything goes live.",
    icon: <FileText className="h-5 w-5" aria-hidden="true" />,
  },
  {
    number: "03",
    title: "Follow the results",
    description: "Track published work and progress from one shared workspace.",
    icon: <BarChart3 className="h-5 w-5" aria-hidden="true" />,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[#edf4f8] text-[#19364b] dark:bg-[#142635] dark:text-[#f1f3ed]">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="RedditOps home" className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 overflow-hidden rounded-full ring-2 ring-primary/60 bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand-logo.png" alt="RedditOps logo" className="h-full w-full scale-[1.32] object-cover" />
          </span>
          <span className="text-sm font-bold tracking-[-0.03em]">redditops<span className="text-primary">.</span></span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-6">
          <a href="#how-it-works" className="hidden text-sm font-medium text-[#5c7180] transition-colors hover:text-[#19364b] dark:text-[#aec1cd] dark:hover:text-white sm:inline">How it works</a>
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#19364b] px-4 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 dark:bg-[#ef8b64] dark:text-[#19364b]">
            Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:px-12 lg:pb-28 lg:pt-20">
        <div className="absolute -left-40 top-0 -z-0 h-[32rem] w-[32rem] rounded-full bg-[#ef8b64]/25 blur-[100px] dark:bg-[#ef8b64]/[0.08]" />
        <div className="relative z-10 max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d6e2e9] bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#5c7180] shadow-sm dark:border-[#345064] dark:bg-[#1d3444] dark:text-[#bdccd5]">
            <span className="h-2 w-2 rounded-full bg-[#83ad1c] ring-4 ring-[#83ad1c]/15" />
            A calmer way to run Reddit campaigns
          </div>
          <h1 className="max-w-[12ch] text-[3.5rem] font-semibold leading-[0.98] tracking-[-0.075em] sm:text-7xl lg:text-[5.4rem]">
            Good work. <span className="text-[#c64537]">In the open.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#5c7180] sm:text-lg sm:leading-8 dark:text-[#aec1cd]">
            A shared workspace for your Reddit marketing, from the first brief to the final live link. Know what is happening, what needs you, and what comes next.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/login" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#19364b] px-6 text-sm font-semibold text-white shadow-lg shadow-[#19364b]/10 transition-all hover:-translate-y-0.5 hover:shadow-xl dark:bg-[#ef8b64] dark:text-[#19364b]">
              Open your workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a href="#how-it-works" className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-[#5c7180] transition-colors hover:bg-white/70 dark:text-[#bdccd5] dark:hover:bg-white/5">
              See how it works <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <div className="mt-9 flex items-center gap-3 text-xs font-medium text-[#5c7180] dark:text-[#aec1cd]">
            <span className="flex -space-x-2" aria-hidden="true">
              <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#edf4f8] bg-[#efb49b] text-[10px] font-bold text-[#54382e] dark:border-[#142635]">A</span>
              <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#edf4f8] bg-[#bfd7e4] text-[10px] font-bold text-[#33422f] dark:border-[#142635]">C</span>
              <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#edf4f8] bg-[#e7c6c1] text-[10px] font-bold text-[#4a3b5f] dark:border-[#142635]">R</span>
            </span>
            <span>Agency and client, working side by side</span>
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[36rem] lg:ml-auto">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full border border-[#c6d59c] dark:border-[#465533]" />
          <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#e7b695]/40 blur-2xl" />
          <div className="relative rotate-[1deg] rounded-[1.7rem] border border-[#dfe3da] bg-white p-3 shadow-[0_32px_80px_-38px_rgba(31,41,27,0.32)] sm:p-4 dark:border-[#345064] dark:bg-[#1d3444] dark:shadow-black/30">
            <div className="flex items-center justify-between border-b border-[#e5edf2] px-3 pb-4 dark:border-[#345064]">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f8dfd6] text-[#a43f33] dark:bg-[#543c3c] dark:text-[#ef8b64]"><CircleDot className="h-4 w-4" aria-hidden="true" /></span>
                <div><p className="text-xs font-bold">Workspace</p><p className="mt-0.5 text-[10px] text-[#788e9c]">Acme Studio · Client view</p></div>
              </div>
              <span className="rounded-full bg-[#f0f5f8] px-2.5 py-1 text-[10px] font-semibold text-[#637b8b] dark:bg-[#252d25] dark:text-[#bac5b5]">This month</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 p-2 pt-4 sm:gap-3 sm:p-3 sm:pt-5">
              {[["In progress", "08", "#ef8b64"], ["For review", "03", "#ef8b64"], ["Published", "12", "#c3dbe8"]].map(([label, value, color]) => (
                <div key={label} className="rounded-xl border border-[#e5edf2] bg-[#f7fafc] p-3 sm:p-4 dark:border-[#345064] dark:bg-[#233d4f]">
                  <span className="mb-3 block h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  <p className="text-[10px] font-medium text-[#788e9c] sm:text-[11px]">{label}</p><p className="mt-1 text-2xl font-semibold tracking-[-0.05em]">{value}</p>
                </div>
              ))}
            </div>
            <div className="mx-2 mb-2 rounded-xl border border-[#e5edf2] p-3 sm:mx-3 sm:mb-3 sm:p-4 dark:border-[#345064]">
              <div className="mb-3 flex items-center justify-between"><div><p className="text-xs font-bold">Recent deliverables</p><p className="mt-1 text-[10px] text-[#788e9c]">A clear view of what is moving</p></div><span className="text-[10px] font-semibold text-[#c64537]">View all <span aria-hidden="true">↗</span></span></div>
              <div className="space-y-1">
                <div className="flex items-center gap-3 rounded-lg bg-[#edf4f8] p-2.5 dark:bg-[#233d4f]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f8e7e1] text-[#aa4b3b]"><MessageCircle className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">Community launch thread</p><p className="mt-0.5 text-[10px] text-[#788e9c]">r/startups · Draft ready</p></div><span className="rounded-full bg-[#f8e7e1] px-2 py-1 text-[9px] font-semibold text-[#a34e3d]">Review</span></div>
                <div className="flex items-center gap-3 rounded-lg p-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f8e7e1] text-[#a34e3d]"><CheckCheck className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">Founder AMA recap</p><p className="mt-0.5 text-[10px] text-[#788e9c]">r/saas · Published yesterday</p></div><span className="rounded-full bg-[#f8e7e1] px-2 py-1 text-[9px] font-semibold text-[#a34e3d]">Live</span></div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-2 flex items-center gap-2 rounded-xl border border-[#d6e2e9] bg-white px-3 py-2.5 shadow-lg sm:-right-5 dark:border-[#345064] dark:bg-[#233d4f]"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#f8e7e1] text-[#a34e3d]"><Check className="h-4 w-4" aria-hidden="true" /></span><span className="text-[10px] font-semibold">Nothing goes live without your say</span></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-[#d6e2e9] bg-white/55 dark:border-[#345064] dark:bg-[#151a15]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c64537]">The workflow</p><h2 className="mt-3 max-w-lg text-3xl font-semibold tracking-[-0.055em] sm:text-4xl">From brief to live, <span className="text-[#788e9c]">without the guesswork.</span></h2></div>
            <p className="max-w-sm text-sm leading-6 text-[#5c7180] dark:text-[#aec1cd]">One shared place for the plan, the conversation, and every piece of work in between.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {workflow.map((step) => <article key={step.number} className="group rounded-2xl border border-[#d6e2e9] bg-[#f7fafc] p-5 transition-transform hover:-translate-y-1 sm:p-6 dark:border-[#345064] dark:bg-[#203a4c]"><div className="mb-8 flex items-center justify-between"><span className="text-xs font-semibold tracking-widest text-[#9aa397]">{step.number}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f8e7e1] text-[#a34e3d] transition-transform group-hover:rotate-[-6deg] dark:bg-[#303e24] dark:text-[#ef8b64]">{step.icon}</span></div><h3 className="text-lg font-semibold tracking-tight">{step.title}</h3><p className="mt-2 max-w-xs text-sm leading-6 text-[#5c7180] dark:text-[#aec1cd]">{step.description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-16 lg:px-12">
        <div className="flex items-start gap-3"><span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f8dfd6] text-[#a43f33] dark:bg-[#543c3c] dark:text-[#ef8b64]"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span><div><p className="text-sm font-semibold">A private workspace, provisioned by your agency</p><p className="mt-1 text-sm text-[#5c7180] dark:text-[#aec1cd]">Your team will share sign-in details when your account is ready.</p></div></div>
        <Link href="/login" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-[#d6e2e9] px-5 text-sm font-semibold transition-colors hover:bg-white sm:self-auto dark:border-[#345064] dark:hover:bg-[#233d4f]">Go to sign in <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </section>
      <footer className="border-t border-[#d6e2e9] px-5 py-5 text-center text-xs text-[#788e9c] dark:border-[#345064]">© RedditOps · Thoughtful campaigns, clearly delivered.</footer>
    </main>
  );
}
