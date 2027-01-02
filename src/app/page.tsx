import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  MessageSquare,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { FaRedditAlien, FaTelegram } from "react-icons/fa6";
import { SiBitcoin, SiTether } from "react-icons/si";
import { SmoothScrollProvider } from "@/components/motion/smooth-scroll-provider";
import { PublicHeader } from "@/components/layout/public-header";
import { listPublicAccountsShowcase } from "@/features/store/queries";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const comparisonRows = [
  ["Copy-paste templates", "Written around your topic and audience"],
  ["Random subreddits", "Niche-matched, rules checked first"],
  ["Brand-new accounts", "Aged 5–11 yr profiles with real history"],
  ["Unclear scope & price", "Fixed price, 24-hour turnaround"],
];

const promises = [
  "No fake engagement or vote manipulation",
  "No hidden endorsements — affiliations are disclosed",
  "Fixed pricing, zero surprise fees",
  "Refund for any undelivered work",
];

const faqs = [
  {
    q: "Can I choose my preferred subreddit?",
    a: "Yes. We review its relevance and community rules before confirming the placement.",
  },
  {
    q: "Can I provide my own content?",
    a: "Absolutely. Share your draft, product info, or key talking points and we will review them.",
  },
  {
    q: "How long does delivery take?",
    a: "24 hours after order confirmation and receipt of complete requirements.",
  },
  {
    q: "Can I order multiple posts or comments?",
    a: "Yes. Use our Custom Order Builder to select exact quantities and get instant pricing.",
  },
  {
    q: "Do you guarantee traffic or permanent placement?",
    a: "No. Traffic, community responses, and moderation decisions are outside our control. We never offer fake engagement, hidden endorsements, or vote manipulation.",
  },
  {
    q: "What is your refund policy?",
    a: "Refunds are available for undelivered work. Completed work is non-refundable unless it differs from the agreed service. Removal by Reddit or community moderators is not covered.",
  },
];

export default async function HomePage() {
  const accounts = await listPublicAccountsShowcase();

  return (
    <SmoothScrollProvider>
    <div className="min-h-dvh text-foreground">
      <PublicHeader />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border bg-[#141416] text-[#fafafa]">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-35" />
        <div className="pointer-events-none absolute -left-24 top-0 h-[28rem] w-[28rem] rounded-full bg-[#e9372f]/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#e9372f]/10 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-12">
          <div>
            <div data-gsap="hero" className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#e9372f]">
              <FaRedditAlien className="h-3.5 w-3.5" aria-hidden="true" />
              Aged 5–11 Year Reddit Profiles
            </div>

            <h1 data-gsap="hero" className="text-4xl font-bold leading-[1.04] tracking-[-0.04em] text-[#fafafa] sm:text-6xl lg:text-[4.25rem]">
              Stop being invisible on{" "}
              <span className="kl-gradient-text">Reddit.</span>
            </h1>

            <p data-gsap="hero" className="mt-5 max-w-xl text-base leading-7 text-[#a1a1aa] sm:text-lg">
              Your brand. Your niche. The right conversation. Custom Reddit{" "}
              <strong className="text-[#fafafa]">Posts ($49)</strong> and{" "}
              <strong className="text-[#fafafa]">Comments ($39)</strong> written
              with context and a 24-hour turnaround.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/order"
                className="kl-gradient-bg inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] px-6 text-sm font-semibold text-white shadow-lg shadow-[#dc2626]/20 transition-all hover:-translate-y-0.5 hover:opacity-95"
              >
                Build Custom Order
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/accounts"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-[#3f3f46] bg-[#141416] px-6 text-sm font-semibold text-[#fafafa] transition-colors hover:border-slate-500 hover:bg-[#18181b]"
              >
                <Users className="h-4 w-4 text-[#e9372f]" aria-hidden="true" />
                Browse Aged Accounts
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-[#a1a1aa]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Aged accounts available now
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#e9372f]" />
                24h turnaround
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Disclosed &amp; manual
              </span>
            </div>
          </div>

          {/* Stitch Obsidian Execution Telemetry Card */}
          <div data-gsap="hero" className="relative rounded-2xl border border-[#27272a] bg-[#141416] p-6 shadow-xl shadow-black/50 sm:p-7">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 overflow-hidden rounded-full border border-[#27272a] bg-[#18181b]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand-logo.png"
                    alt="RedditOps"
                    className="h-full w-full scale-[1.32] object-cover"
                  />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#fafafa]">
                    Execution Telemetry
                  </p>
                  <p className="font-mono text-[11px] text-[#a1a1aa]">
                    MANUAL DESK · VERIFIED
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#34d399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                Active
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#27272a] bg-[#18181b] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa]">
                  Reddit Post
                </p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
                  $49
                </p>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  Research + custom copy
                </p>
              </div>
              <div className="rounded-xl border border-[#27272a] bg-[#18181b] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa]">
                  Reddit Comment
                </p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#e9372f]">
                  $39
                </p>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  Thread review + reply
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {(accounts.length > 0
                ? accounts.slice(0, 3)
                : [
                    { label: "Acc-1", status: "active" as const, karma: 90, accountAgeYears: 11 },
                    { label: "Acc-2", status: "active" as const, karma: 85, accountAgeYears: 9 },
                    { label: "Acc-3", status: "in_use" as const, karma: 77, accountAgeYears: 6 },
                  ]
              ).map((acc) => (
                <div
                  key={acc.label}
                  className="flex items-center justify-between rounded-xl border border-[#27272a] bg-[#18181b] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-[#fafafa]">
                      {acc.label}
                    </span>
                    <span className="font-mono text-[#a1a1aa]">
                      {acc.karma !== null ? `${acc.karma} karma` : "Verified"} ·{" "}
                      {acc.accountAgeYears !== null ? `${acc.accountAgeYears}y` : "Aged"}
                    </span>
                  </div>
                  <span
                    className={
                      acc.status === "active"
                        ? "rounded-full bg-[#10b981]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#34d399]"
                        : "rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#fbbf24]"
                    }
                  >
                    {acc.status === "active" ? "Available" : "Booked"}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 h-1 w-full rounded-full bg-gradient-to-r from-[#e9372f] to-[#d1382e]" />

            <Link
              href="/accounts"
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#27272a] bg-[#18181b] py-2.5 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] hover:text-[#e9372f]"
            >
              Inspect full inventory
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Two Core Services
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Simple pricing. Zero guesswork.
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted">
            Order single placements or mix custom volumes of posts and comments
            in one checkout with instant total calculation.
          </p>
        </div>

        <div data-gsap="stagger" className="grid gap-6 md:grid-cols-2">
          <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface p-7 transition-all hover:border-primary/60 hover:shadow-xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#dc2626] to-[#ea580c]" />
            <div className="flex items-center justify-between">
              <Badge variant="primary">SERVICE 01</Badge>
              <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <h3 className="mt-5 text-2xl font-bold tracking-tight">
              Reddit Posts
            </h3>
            <p className="mt-2 text-sm text-muted">
              Start a conversation worth having — product launches, service
              introductions, or genuine community feedback.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {[
                "Niche-specific community research & rules check",
                "Custom content written in the community's tone",
                "Published manually where permitted from aged profiles",
                "You review drafts before confirmation",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
              <div>
                <span className="font-mono text-4xl font-bold">$49</span>
                <span className="ml-1 text-sm text-muted">/ post</span>
              </div>
              <Link
                href="/order?posts=1&comments=0"
                className="kl-gradient-bg inline-flex h-11 items-center gap-2 rounded-[var(--radius)] px-5 text-sm font-semibold text-white hover:opacity-90"
              >
                Order Post
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface p-7 transition-all hover:border-primary/60 hover:shadow-xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ea580c] to-[#f59e0b]" />
            <div className="flex items-center justify-between">
              <Badge variant="warning">SERVICE 02</Badge>
              <MessageSquare
                className="h-5 w-5 text-primary"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-2xl font-bold tracking-tight">
              Reddit Comments
            </h3>
            <p className="mt-2 text-sm text-muted">
              The conversation has already started. Send us a thread and we
              craft a helpful, context-aware reply.
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {[
                "Full thread review for context and tone",
                "Value-first reply written specifically for the discussion",
                "Transparent mentions — affiliations are disclosed",
                "24-hour turnaround after confirmation",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
              <div>
                <span className="font-mono text-4xl font-bold">$39</span>
                <span className="ml-1 text-sm text-muted">/ comment</span>
              </div>
              <Link
                href="/order?posts=0&comments=1"
                className="kl-gradient-bg inline-flex h-11 items-center gap-2 rounded-[var(--radius)] px-5 text-sm font-semibold text-white hover:opacity-90"
              >
                Order Comment
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARISON */}
      <section className="border-y border-border bg-surface/50">
        <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 lg:px-12">
          <div className="mb-10 text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Why RedditOps
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              The Usual Way vs. The RedditOps Way
            </h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="grid grid-cols-2 border-b border-border bg-background/60 px-6 py-4 font-mono text-xs font-semibold uppercase tracking-wider">
              <span className="text-muted">The Usual Way</span>
              <span className="text-primary">The RedditOps Way</span>
            </div>
            <div className="divide-y divide-border">
              {comparisonRows.map(([usual, ours]) => (
                <div
                  key={usual}
                  className="grid grid-cols-1 gap-2 px-6 py-4 text-sm sm:grid-cols-2 sm:gap-4"
                >
                  <span className="inline-flex items-center gap-2 text-muted">
                    <X
                      className="h-4 w-4 shrink-0 text-danger/70"
                      aria-hidden="true"
                    />
                    {usual}
                  </span>
                  <span className="inline-flex items-center gap-2 font-medium text-foreground">
                    <Check
                      className="h-4 w-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    {ours}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 STEPS + TRUST */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Get started in 3 simple steps
          </h2>
          <p className="mt-2 font-mono text-xs uppercase tracking-wider text-muted">
            24-hour turnaround after confirmation
          </p>
        </div>

        <div data-gsap="stagger" className="grid gap-5 md:grid-cols-3">
          {[
            [
              "01",
              "Generate Your Order ID",
              "Pick a preset plan or exact quantities of posts ($49) and comments ($39) to calculate your total instantly.",
            ],
            [
              "02",
              "Pay via Cryptomus or Telegram",
              "Checkout with Cryptomus right away, or copy your Order ID and message our Telegram bot for other payment methods.",
            ],
            [
              "03",
              "Receive Live Delivery",
              "We review rules, publish manually from aged accounts, and send live links within 24 hours.",
            ],
          ].map(([num, title, desc]) => (
            <div
              key={num}
              className="rounded-2xl border border-border bg-surface p-6"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-bold text-primary">
                {num}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold">Simple Payment Options</h3>
                <p className="mt-1 text-sm text-muted">
                  Pay with <strong>Crypto via Cryptomus</strong> directly after
                  generating your Order ID, or contact our Telegram bot for
                  Credit Card and additional methods.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-muted">
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px]">
                    <SiBitcoin className="h-3.5 w-3.5 text-amber-400" /> BTC
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px]">
                    <SiTether className="h-3.5 w-3.5 text-emerald-400" /> USDT
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px]">
                    <FaTelegram className="h-3.5 w-3.5 text-sky-400" /> Telegram
                  </span>
                </div>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success/10 text-success">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold">Our Promises</h3>
              <ul className="mt-1.5 space-y-1 text-sm text-muted">
                {promises.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border bg-surface/40">
        <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8 lg:px-12">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted">
              Clear answers. Transparent expectations.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-border bg-surface px-5 py-4 transition-colors open:border-primary/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden border-t border-border bg-[#141416] px-5 py-20 text-center text-[#fafafa]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f97316]/60 to-transparent" />
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-[#fafafa] sm:text-4xl">
            Let&apos;s get people talking.
          </h2>
          <p className="mt-3 text-sm text-[#a1a1aa] sm:text-base">
            Research. Relevance. Delivery. Start your custom Reddit campaign in
            under 60 seconds.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/order"
              className="kl-gradient-bg inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] px-6 text-sm font-semibold text-white hover:opacity-95 sm:w-auto"
            >
              Create Custom Order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/order"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[#3f3f46] bg-[#141416] px-6 text-sm font-semibold text-[#fafafa] hover:border-[#e9372f] hover:text-[#e9372f] sm:w-auto"
            >
              <FaTelegram className="h-4 w-4 text-[#e9372f]" aria-hidden="true" />
              More Payment Methods
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-6 text-center font-mono text-xs text-muted">
        © RedditOps · The Right Topic. The Right Community.
      </footer>
    </div>
    </SmoothScrollProvider>
  );
}
