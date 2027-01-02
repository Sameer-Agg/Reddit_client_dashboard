import { PublicHeader } from "@/components/layout/public-header";
import {
  getPendingOrderFromCookie,
  listPublicPackages,
} from "@/features/store/queries";
import { OrderBuilder } from "@/features/store/components/order-builder";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ posts?: string; comments?: string }>;
}) {
  const params = await searchParams;
  const [packages, initialPendingOrder] = await Promise.all([
    listPublicPackages(),
    getPendingOrderFromCookie(),
  ]);

  const initialPosts =
    params.posts !== undefined ? Math.max(0, Number(params.posts) || 0) : 1;
  const initialComments =
    params.comments !== undefined
      ? Math.max(0, Number(params.comments) || 0)
      : 2;

  const mockPaymentEnabled = process.env.MOCK_PAYMENT_ENABLED === "true";

  return (
    <div className="min-h-dvh text-[#fafafa]">
      <PublicHeader />

      <section className="relative overflow-hidden border-b border-[#27272a] bg-[#141416]">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 30% 0%, rgba(231, 71, 60, 0.1), transparent 65%)",
          }}
        />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-2 px-6 py-12 lg:px-12">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#e9372f]">
            24H TURNAROUND · FIXED PRICING
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#fafafa] sm:text-4xl">
            Plans &amp; Custom Order Builder
          </h1>
          <p className="max-w-2xl text-sm text-[#a1a1aa] sm:text-base">
            Select a preset package or customize your Reddit Posts ($49) and
            Comments ($39) below.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-6 py-10 lg:px-12">
        <OrderBuilder
          packages={packages}
          initialPosts={initialPosts}
          initialComments={initialComments}
          initialPendingOrder={initialPendingOrder}
          mockPaymentEnabled={mockPaymentEnabled}
        />
      </main>
    </div>
  );
}
