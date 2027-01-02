import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { FaRedditAlien } from "react-icons/fa6";
import { SmoothScrollProvider } from "@/components/motion/smooth-scroll-provider";
import { PublicHeader } from "@/components/layout/public-header";
import { listPublicAccountsShowcase } from "@/features/store/queries";
import { AccountsInventory } from "@/features/store/components/accounts-inventory";

export const dynamic = "force-dynamic";

export default async function PublicAccountsPage() {
  const accounts = await listPublicAccountsShowcase();

  return (
    <SmoothScrollProvider>
      <div className="min-h-dvh text-[#fafafa]">
        <PublicHeader />

        <section className="relative overflow-hidden border-b border-[#27272a] bg-[#141416]">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 0%, rgba(231, 71, 60, 0.1), transparent 65%)",
            }}
          />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-3 px-6 py-12 lg:px-12">
            <div data-gsap="hero" className="flex flex-col gap-2.5">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e9372f]">
                <FaRedditAlien className="h-3.5 w-3.5" aria-hidden="true" />
                High Karma Accounts
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-[#fafafa] sm:text-5xl">
                Aged Reddit Accounts
              </h1>
              <p className="max-w-2xl text-sm text-[#a1a1aa] sm:text-base">
                Vetted profiles ranked from highest karma. Real usernames stay
                masked for account integrity.
              </p>
            </div>
          </div>
        </section>

        <main className="mx-auto max-w-7xl px-6 py-10 lg:px-12">
          <AccountsInventory accounts={accounts} />

          <div className="relative mt-14 overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] p-7 shadow-xl shadow-black/40 sm:p-8">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#e9372f]/80 to-transparent" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#e9372f]/12 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#e9372f]/30 bg-[#e9372f]/10 text-[#e9372f]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e9372f]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#e9372f]" />
                    Expanding Inventory
                  </span>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-[#fafafa]">
                    More aged accounts coming soon
                  </h2>
                  <p className="mt-1 max-w-xl text-sm text-[#a1a1aa]">
                    Need specific karma or account age? Build your order and
                    share your Order ID with our Telegram bot for custom
                    matching.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link
                  href="/order"
                  className="kl-gradient-bg inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-lg shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
                >
                  Build Custom Order
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
