"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  checkUsernameAction,
  clearPendingOrderCookieAction,
  completeCryptomusPasswordAction,
  createPublicOrderAction,
  expirePendingOrderAction,
  getPublicOrderStatusAction,
  type CreatedPublicOrderSummary,
} from "@/features/store/actions";
import type { PackageRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const POST_UNIT_USD = 49;
const COMMENT_UNIT_USD = 39;

const inputClass =
  "h-11 w-full rounded-lg border border-[#3f3f46] bg-[#18181b] px-3.5 text-sm text-[#fafafa] placeholder:text-[#71717a] transition-colors focus:border-[#e9372f] focus:bg-[#141416] focus:outline-none";

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function OrderBuilder({
  packages,
  initialPosts = 1,
  initialComments = 2,
  initialPendingOrder = null,
  mockPaymentEnabled = false,
}: {
  packages: PackageRow[];
  initialPosts?: number;
  initialComments?: number;
  initialPendingOrder?: CreatedPublicOrderSummary | null;
  mockPaymentEnabled?: boolean;
}) {
  const router = useRouter();

  const [selectedPackageId, setSelectedPackageId] = React.useState<string>("");
  const [postCount, setPostCount] = React.useState(initialPosts);
  const [commentCount, setCommentCount] = React.useState(initialComments);
  const [username, setUsername] = React.useState("");
  const [usernameCheck, setUsernameCheck] = React.useState<{
    status: "idle" | "checking" | "available" | "taken";
    message?: string;
  }>({ status: "idle" });
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [telegramHandle, setTelegramHandle] = React.useState("");
  const [showBrief, setShowBrief] = React.useState(false);
  const [website, setWebsite] = React.useState("");
  const [preferredSubreddits, setPreferredSubreddits] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = React.useState<string | null>(null);

  const [order, setOrder] = React.useState<CreatedPublicOrderSummary | null>(
    initialPendingOrder
  );
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [remainingMs, setRemainingMs] = React.useState<number>(() => {
    if (!initialPendingOrder?.expiresAt) return 25 * 60 * 1000;
    return Math.max(
      0,
      new Date(initialPendingOrder.expiresAt).getTime() - Date.now()
    );
  });
  const [mockBusy, setMockBusy] = React.useState<
    null | "cryptomus" | "telegram"
  >(null);

  const [setupPassword, setSetupPassword] = React.useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = React.useState("");
  const [showSetupPass, setShowSetupPass] = React.useState(false);
  const [showSetupConfirm, setShowSetupConfirm] = React.useState(false);
  const [setupError, setSetupError] = React.useState<string | null>(null);
  const [setupSubmitting, setSetupSubmitting] = React.useState(false);

  React.useEffect(() => {
    const trimmed = username.trim();
    if (trimmed.length < 3) return;

    const timer = setTimeout(async () => {
      const res = await checkUsernameAction(trimmed);
      if (res.ok) {
        setUsernameCheck({
          status: res.data.available ? "available" : "taken",
          message: res.data.message,
        });
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [username]);

  React.useEffect(() => {
    if (!order || order.paymentStatus !== "pending") return;

    const targetTime = new Date(order.expiresAt).getTime();
    const tick = () => {
      const diff = Math.max(0, targetTime - Date.now());
      setRemainingMs(diff);
      if (diff === 0) {
        void expirePendingOrderAction(order.orderCode).then(() => {
          setOrder(null);
          setExpiredNotice(
            `Order ${order.orderCode} expired after 25 minutes and was removed. Please create a new order.`
          );
        });
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [order]);

  React.useEffect(() => {
    if (!order || order.paymentStatus !== "pending") return;

    const poll = setInterval(async () => {
      const res = await getPublicOrderStatusAction(order.orderCode);
      if (!res.ok) {
        setOrder(null);
        setExpiredNotice(
          "Your pending order expired or was removed. Please create a new order."
        );
        return;
      }

      if (res.data.paymentStatus === "paid") {
        if (res.data.paidVia === "telegram") {
          await clearPendingOrderCookieAction();
          router.push("/login");
          return;
        }
        setOrder(res.data);
      }
    }, 3000);

    return () => clearInterval(poll);
  }, [order, router]);

  const selectedPkg = packages.find((p) => p.id === selectedPackageId);
  const displayPosts = selectedPkg ? selectedPkg.post_quota : postCount;
  const displayComments = selectedPkg
    ? selectedPkg.comment_quota
    : commentCount;
  const totalCents = selectedPkg
    ? selectedPkg.price_cents
    : (postCount * POST_UNIT_USD + commentCount * COMMENT_UNIT_USD) * 100;

  const copyText = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExpiredNotice(null);

    if (usernameCheck.status !== "available") {
      setError(
        usernameCheck.message || "Please choose an available username first."
      );
      return;
    }

    setSubmitting(true);
    const res = await createPublicOrderAction({
      packageId: selectedPackageId,
      postCount,
      commentCount,
      username: username.trim(),
      customerEmail: customerEmail.trim(),
      telegramHandle: telegramHandle.trim(),
      website,
      preferredSubreddits,
      notes,
      paymentMethod: "cryptomus",
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error.message);
      return;
    }

    setRemainingMs(
      Math.max(0, new Date(res.data.expiresAt).getTime() - Date.now())
    );
    setOrder(res.data);
  };

  const handleMockPay = async (paidVia: "cryptomus" | "telegram") => {
    if (!order) return;
    setMockBusy(paidVia);
    setError(null);
    try {
      const resp = await fetch("/api/payments/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode: order.orderCode, paidVia }),
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        result?: { setupToken: string; paidVia: "cryptomus" | "telegram" };
      };
      if (!resp.ok || !json.ok) {
        setError(json.error ?? "Mock payment failed.");
        setMockBusy(null);
        return;
      }

      if (paidVia === "telegram") {
        await clearPendingOrderCookieAction();
        router.push("/login");
        return;
      }

      setOrder({
        ...order,
        paymentStatus: "paid",
        paidVia: "cryptomus",
        setupToken: json.result?.setupToken ?? null,
      });
    } catch {
      setError("Network error while simulating payment.");
    } finally {
      setMockBusy(null);
    }
  };

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order?.setupToken) return;
    setSetupError(null);
    setSetupSubmitting(true);
    const res = await completeCryptomusPasswordAction({
      orderCode: order.orderCode,
      setupToken: order.setupToken,
      password: setupPassword,
      confirmPassword: setupConfirmPassword,
    });
    setSetupSubmitting(false);
    if (res && !res.ok) {
      setSetupError(res.error.message);
    }
  };

  // STEP 3: Cryptomus Paid -> Set Password & Confirm Password -> Auto Login
  if (
    order &&
    order.paymentStatus === "paid" &&
    order.paidVia === "cryptomus" &&
    order.setupToken
  ) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm p-6 shadow-2xl shadow-black/500 sm:p-8">
        <Badge variant="success" className="w-fit">
          Payment Confirmed
        </Badge>
        <h2 className="mt-3 text-2xl font-bold text-[#fafafa]">
          Set Your Account Password
        </h2>
        <p className="mt-1.5 text-sm text-[#a1a1aa]">
          Order{" "}
          <span className="font-mono font-semibold text-[#fafafa]">
            {order.orderCode}
          </span>{" "}
          is paid. Set a password for{" "}
          <span className="font-mono font-semibold text-[#e9372f]">
            {order.username}
          </span>{" "}
          to enter your dashboard immediately.
        </p>

        <form onSubmit={handleCompleteSetup} className="mt-6 flex flex-col gap-4">
          {setupError ? (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
            >
              {setupError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="setup-password"
              className="text-xs font-semibold text-[#fafafa]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="setup-password"
                type={showSetupPass ? "text" : "password"}
                required
                minLength={8}
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={cn(inputClass, "pr-10")}
              />
              <button
                type="button"
                onClick={() => setShowSetupPass((v) => !v)}
                aria-label={showSetupPass ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#a1a1aa] hover:text-[#fafafa]"
              >
                {showSetupPass ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="setup-confirm-password"
              className="text-xs font-semibold text-[#fafafa]"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="setup-confirm-password"
                type={showSetupConfirm ? "text" : "password"}
                required
                minLength={8}
                value={setupConfirmPassword}
                onChange={(e) => setSetupConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className={cn(inputClass, "pr-10")}
              />
              <button
                type="button"
                onClick={() => setShowSetupConfirm((v) => !v)}
                aria-label={
                  showSetupConfirm ? "Hide password" : "Show password"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#a1a1aa] hover:text-[#fafafa]"
              >
                {showSetupConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={setupSubmitting}
            className="kl-gradient-bg mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white shadow-lg shadow-[#dc2626]/20 transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {setupSubmitting
              ? "Logging you in..."
              : "Save Password & Enter Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  // STEP 2: Active Invoice View (Cookie-persisted + 25-min Countdown Timer)
  if (order) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#27272a] bg-[#141416] p-6 shadow-2xl shadow-black/50 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272a] pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10b981]/30 bg-[#10b981]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#34d399]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              Invoice Active
            </span>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-[#fafafa]">
              Complete Your Payment
            </h2>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              Pay via Cryptomus or our Telegram Bot before the timer expires.
            </p>
          </div>

          <div className="rounded-xl border border-[#e9372f]/35 bg-[#09090b] px-4 py-2.5 text-right">
            <p className="flex items-center justify-end gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e9372f]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Expires In
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#fafafa]">
              {formatCountdown(remainingMs)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272a] bg-[#09090b] p-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
              Order ID · Saved in Browser
            </p>
            <p className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-[#fafafa]">
              {order.orderCode}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => copyText("order-id", order.orderCode)}
            className="h-9 border-[#3f3f46] bg-[#18181b] text-xs font-semibold text-[#fafafa] hover:border-[#e9372f]"
          >
            {copiedKey === "order-id" ? (
              <Check className="h-3.5 w-3.5 text-[#10b981]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedKey === "order-id" ? "Copied!" : "Copy Order ID"}
          </Button>
        </div>

        <div className="mt-4 rounded-xl border border-[#27272a] bg-[#18181b]/70 p-4 text-sm">
          <div className="flex justify-between py-1.5">
            <span className="text-[#a1a1aa]">Account Username</span>
            <span className="font-mono font-semibold text-[#fafafa]">
              {order.username}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-[#a1a1aa]">Plan</span>
            <span className="font-medium text-[#fafafa]">{order.planName}</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-[#a1a1aa]">Reddit Posts</span>
            <span className="font-mono font-medium text-[#fafafa]">
              {order.postCount}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-[#a1a1aa]">Reddit Comments</span>
            <span className="font-mono font-medium text-[#fafafa]">
              {order.commentCount}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between border-t border-[#27272a] pt-3 text-base font-bold">
            <span className="text-[#fafafa]">Total Due</span>
            <span className="font-mono text-2xl text-[#e9372f]">
              {formatUsd(order.totalCents)}
            </span>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-3.5 py-2.5 text-sm text-[#f87171]"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3">
          {order.cryptomusUrl ? (
            <a
              href={order.cryptomusUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="kl-gradient-bg inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-lg shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Pay {formatUsd(order.totalCents)} with Cryptomus
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <div className="rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/10 p-3 text-xs text-[#fbbf24]">
              Cryptomus invoice link is unavailable right now. Copy your Order
              ID and pay via our Telegram Bot below.
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
            <a
              href={order.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#3f3f46] bg-[#18181b] px-4 text-sm font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] hover:text-[#e9372f]"
            >
              <Send className="h-4 w-4 text-[#e9372f]" aria-hidden="true" />
              No Cryptomus? Pay via Telegram Bot
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => copyText("tg-msg", order.orderCode)}
              className="h-11 border-[#3f3f46] bg-[#18181b] px-4 text-xs font-semibold text-[#fafafa]"
            >
              {copiedKey === "tg-msg" ? (
                <Check className="h-4 w-4 text-[#10b981]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedKey === "tg-msg" ? "Copied" : "Copy Order ID"}
            </Button>
          </div>
        </div>

        {mockPaymentEnabled ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#e9372f]/40 bg-[#09090b] p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e9372f]">
              Test Mode · Simulate Payment
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                disabled={mockBusy !== null}
                onClick={() => void handleMockPay("cryptomus")}
                className="h-10 border-[#3f3f46] bg-[#18181b] text-xs font-semibold text-[#fafafa] hover:border-[#e9372f]"
              >
                {mockBusy === "cryptomus"
                  ? "Simulating..."
                  : "Test: Cryptomus Paid"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={mockBusy !== null}
                onClick={() => void handleMockPay("telegram")}
                className="h-10 border-[#3f3f46] bg-[#18181b] text-xs font-semibold text-[#fafafa] hover:border-[#e9372f]"
              >
                {mockBusy === "telegram"
                  ? "Simulating..."
                  : "Test: Telegram Paid"}
              </Button>
            </div>
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-between border-t border-[#27272a] pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#a1a1aa]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" />
            Waiting for payment confirmation…
          </span>
          <button
            type="button"
            onClick={async () => {
              await expirePendingOrderAction(order.orderCode);
              setOrder(null);
            }}
            className="cursor-pointer text-xs font-semibold text-[#a1a1aa] hover:text-[#fafafa]"
          >
            Cancel &amp; start over
          </button>
        </div>
      </div>
    );
  }

  // STEP 1: Stitch 12-Col Obsidian Order Builder
  return (
    <form
      onSubmit={handleCreateOrder}
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Left 7 Cols */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        {expiredNotice ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-4 py-3 text-sm text-[#fbbf24]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{expiredNotice}</span>
          </div>
        ) : null}

        {packages.length > 0 ? (
          <div className="rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#fafafa]">
                Preset Plans
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#a1a1aa]">
                Tap to apply
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedPackageId("")}
                className={cn(
                  "cursor-pointer rounded-xl border p-4 text-left transition-colors",
                  selectedPackageId === ""
                    ? "border-[#e9372f] bg-[#18181b]"
                    : "border-[#27272a] bg-[#18181b] hover:border-[#27272a]"
                )}
              >
                <p className="font-semibold text-[#fafafa]">Custom Order</p>
                <p className="mt-1 font-mono text-xs text-[#a1a1aa]">
                  $49 / post · $39 / comment
                </p>
              </button>
              {packages.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={cn(
                    "cursor-pointer rounded-xl border p-4 text-left transition-colors",
                    selectedPackageId === pkg.id
                      ? "border-[#e9372f] bg-[#18181b]"
                      : "border-[#27272a] bg-[#18181b] hover:border-[#27272a]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#fafafa]">{pkg.name}</p>
                    <p className="font-mono font-bold text-[#e9372f]">
                      {formatUsd(pkg.price_cents)}
                    </p>
                  </div>
                  <p className="mt-1 font-mono text-xs text-[#a1a1aa]">
                    {pkg.post_quota} posts · {pkg.comment_quota} comments
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {selectedPackageId === "" ? (
          <div className="rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm p-6">
            <div className="border-b border-[#27272a] pb-4">
              <h2 className="text-lg font-semibold text-[#fafafa]">
                Custom Order Builder
              </h2>
              <p className="mt-0.5 text-xs text-[#a1a1aa]">
                Dial in exact quantities — pricing updates live.
              </p>
            </div>

            <div className="divide-y divide-[#27272a]">
              {/* Posts row */}
              <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-base font-semibold text-[#fafafa]">
                    Reddit Posts{" "}
                    <span className="font-mono text-sm text-[#e9372f]">
                      — $49 each
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#a1a1aa]">
                    Custom thread published manually from an aged 5–11 yr
                    profile.
                  </p>
                </div>

                <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#27272a] bg-[#18181b] p-1 sm:self-auto">
                  <button
                    type="button"
                    aria-label="Decrease posts"
                    onClick={() => setPostCount((c) => Math.max(0, c - 1))}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded bg-[#141416] shadow-sm text-[#fafafa] transition-colors hover:bg-[#27272a]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="custom-posts"
                    type="number"
                    min={0}
                    max={500}
                    value={postCount}
                    onChange={(e) =>
                      setPostCount(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-12 bg-transparent text-center font-mono text-sm font-bold tabular-nums text-[#fafafa] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase posts"
                    onClick={() => setPostCount((c) => Math.min(500, c + 1))}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded bg-[#141416] shadow-sm text-[#fafafa] transition-colors hover:bg-[#27272a]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Comments row */}
              <div className="flex flex-col justify-between gap-4 pt-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-base font-semibold text-[#fafafa]">
                    Reddit Comments{" "}
                    <span className="font-mono text-sm text-[#e9372f]">
                      — $39 each
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#a1a1aa]">
                    Context-aware reply in a relevant discussion thread.
                  </p>
                </div>

                <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#27272a] bg-[#18181b] p-1 sm:self-auto">
                  <button
                    type="button"
                    aria-label="Decrease comments"
                    onClick={() => setCommentCount((c) => Math.max(0, c - 1))}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded bg-[#141416] shadow-sm text-[#fafafa] transition-colors hover:bg-[#27272a]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="custom-comments"
                    type="number"
                    min={0}
                    max={500}
                    value={commentCount}
                    onChange={(e) =>
                      setCommentCount(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-12 bg-transparent text-center font-mono text-sm font-bold tabular-nums text-[#fafafa] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase comments"
                    onClick={() => setCommentCount((c) => Math.min(500, c + 1))}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded bg-[#141416] shadow-sm text-[#fafafa] transition-colors hover:bg-[#27272a]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Account Details */}
        <div className="rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm p-6">
          <div className="border-b border-[#27272a] pb-4">
            <h2 className="text-lg font-semibold text-[#fafafa]">
              Account Details
            </h2>
            <p className="mt-0.5 text-xs text-[#a1a1aa]">
              Choose a unique username for your dashboard login. Email and
              Telegram are optional.
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor="ord-username"
                className="text-xs font-semibold text-[#fafafa]"
              >
                Username <span className="text-[#e9372f]">*</span>
              </label>
              <div className="relative">
                <input
                  id="ord-username"
                  required
                  value={username}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setUsername(nextVal);
                    const t = nextVal.trim();
                    if (!t) {
                      setUsernameCheck({ status: "idle" });
                    } else if (t.length < 3) {
                      setUsernameCheck({
                        status: "taken",
                        message: "Username must be at least 3 characters",
                      });
                    } else {
                      setUsernameCheck({ status: "checking" });
                    }
                  }}
                  placeholder="e.g. acme_founder"
                  className={cn(inputClass, "pr-10 font-mono")}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {usernameCheck.status === "checking" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#a1a1aa]" />
                  ) : usernameCheck.status === "available" ? (
                    <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
                  ) : usernameCheck.status === "taken" ? (
                    <XCircle className="h-4 w-4 text-[#ef4444]" />
                  ) : null}
                </span>
              </div>
              {usernameCheck.status === "available" ? (
                <p className="text-xs font-medium text-[#10b981]">
                  ✓ {usernameCheck.message}
                </p>
              ) : usernameCheck.status === "taken" ? (
                <p className="text-xs font-medium text-[#ef4444]">
                  {usernameCheck.message}
                </p>
              ) : (
                <p className="text-xs text-[#a1a1aa]">
                  3–24 characters (letters, numbers, _, ., -)
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="ord-email"
                className="text-xs font-semibold text-[#fafafa]"
              >
                Email <span className="text-[#a1a1aa]">(Optional)</span>
              </label>
              <input
                id="ord-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@brand.com"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="ord-tg"
                className="text-xs font-semibold text-[#fafafa]"
              >
                Telegram <span className="text-[#a1a1aa]">(Optional)</span>
              </label>
              <input
                id="ord-tg"
                value={telegramHandle}
                onChange={(e) => setTelegramHandle(e.target.value)}
                placeholder="@yourhandle"
                className={inputClass}
              />
            </div>
          </div>

          {/* Collapsible Optional Campaign Brief */}
          <div className="mt-5 border-t border-[#27272a] pt-4">
            <button
              type="button"
              onClick={() => setShowBrief((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-[#a1a1aa] hover:text-[#fafafa]"
            >
              <span>Add website, target subreddits, or notes (Optional)</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  showBrief && "rotate-180"
                )}
              />
            </button>

            {showBrief ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ord-website"
                    className="text-xs font-semibold text-[#fafafa]"
                  >
                    Website
                  </label>
                  <input
                    id="ord-website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://yourbrand.com"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ord-subreddits"
                    className="text-xs font-semibold text-[#fafafa]"
                  >
                    Preferred Subreddits
                  </label>
                  <input
                    id="ord-subreddits"
                    value={preferredSubreddits}
                    onChange={(e) => setPreferredSubreddits(e.target.value)}
                    placeholder="r/saas, r/startups"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label
                    htmlFor="ord-notes"
                    className="text-xs font-semibold text-[#fafafa]"
                  >
                    Campaign Notes
                  </label>
                  <textarea
                    id="ord-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Key talking points, tone, or product info..."
                    className="w-full rounded-lg border border-[#27272a] bg-[#18181b] p-3 text-sm text-[#fafafa] placeholder:text-[#71717a] focus:border-[#e9372f] focus:outline-none"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Right 5 Cols: Sticky Order Summary + Primary CTA */}
      <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
        <div className="rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm p-6 shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#fafafa]">
                Order Summary
              </h2>
              <p className="mt-0.5 text-xs text-[#a1a1aa]">
                25-min invoice hold · 24h turnaround
              </p>
            </div>
            <span className="rounded-full bg-[#10b981]/10 px-2.5 py-1 font-mono text-[10px] font-medium text-[#34d399]">
              Fixed Rate
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#a1a1aa]">Username</span>
              <span className="font-mono font-semibold text-[#fafafa]">
                {username.trim() || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#a1a1aa]">Plan</span>
              <span className="font-medium text-[#fafafa]">
                {selectedPkg ? selectedPkg.name : "Custom Order"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#a1a1aa]">
                Reddit Posts ({displayPosts} × $49)
              </span>
              <span className="font-mono font-medium text-[#fafafa]">
                {selectedPkg
                  ? `${displayPosts}`
                  : formatUsd(displayPosts * POST_UNIT_USD * 100)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#a1a1aa]">
                Reddit Comments ({displayComments} × $39)
              </span>
              <span className="font-mono font-medium text-[#fafafa]">
                {selectedPkg
                  ? `${displayComments}`
                  : formatUsd(displayComments * COMMENT_UNIT_USD * 100)}
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between border-t border-[#27272a] pt-4">
              <span className="text-base font-semibold text-[#fafafa]">
                Total
              </span>
              <span className="font-mono text-3xl font-bold text-[#e9372f]">
                {formatUsd(totalCents)}
              </span>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting || usernameCheck.status !== "available"}
            className="kl-gradient-bg mt-6 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-lg shadow-[#dc2626]/25 transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? "Generating Invoice..."
              : `Generate Order & Invoice (${formatUsd(totalCents)})`}
          </button>

          {usernameCheck.status !== "available" ? (
            <p className="mt-2.5 text-center text-[11px] text-[#a1a1aa]">
              Enter an available username on the left to continue.
            </p>
          ) : null}

          <div className="mt-5 rounded-xl border border-[#27272a] bg-[#18181b] p-3.5 text-xs leading-5 text-[#a1a1aa]">
            After generating your invoice, pay with{" "}
            <strong className="text-[#fafafa]">Cryptomus</strong> (instant
            password setup) or{" "}
            <strong className="text-[#fafafa]">Telegram Bot</strong> (receive
            login link + temp password in Telegram).
          </div>
        </div>
      </div>
    </form>
  );
}
