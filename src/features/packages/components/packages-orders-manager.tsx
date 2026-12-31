"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Package, Plus, ShoppingBag } from "lucide-react";
import {
  createOrderAndProjectAction,
  createPackageAction,
  togglePackageActiveAction,
  updateOrderPaymentAction,
  updatePackageAction,
} from "@/features/packages/actions";
import type { OrderWithProject } from "@/features/packages/queries";
import type { PackageRow, PaymentStatus } from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const paymentBadgeVariant: Record<PaymentStatus, BadgeVariant> = {
  paid: "success",
  pending: "warning",
  refunded: "neutral",
  cancelled: "danger",
};

function formatDollars(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function PackagesOrdersManager({
  packages,
  orders,
  clientOptions,
}: {
  packages: PackageRow[];
  orders: {
    items: OrderWithProject[];
    total: number;
    page: number;
    pageSize: number;
    error?: string;
  };
  clientOptions: { id: string; name: string; company: string | null }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showNewPkg, setShowNewPkg] = React.useState(false);
  const [showNewOrder, setShowNewOrder] = React.useState(false);
  const [editingPkgId, setEditingPkgId] = React.useState<string | null>(null);
  const [editPkgName, setEditPkgName] = React.useState("");
  const [editPkgPosts, setEditPkgPosts] = React.useState("0");
  const [editPkgComments, setEditPkgComments] = React.useState("0");
  const [editPkgPrice, setEditPkgPrice] = React.useState("0");
  const [busyPkgId, setBusyPkgId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [pkgState, pkgAction, isSavingPkg] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createPackageAction>> | null,
      fd: FormData
    ) => {
      const res = await createPackageAction(prev, fd);
      if (res.ok) {
        setFeedback({ type: "success", text: "Package plan created." });
        setShowNewPkg(false);
      }
      return res;
    },
    null
  );

  const [orderState, orderAction, isSavingOrder] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createOrderAndProjectAction>> | null,
      fd: FormData
    ) => {
      const res = await createOrderAndProjectAction(prev, fd);
      if (res.ok) {
        setFeedback({
          type: "success",
          text: "Order created and project initialized with snapshotted quotas.",
        });
        setShowNewOrder(false);
      }
      return res;
    },
    null
  );

  const startEditPkg = (pkg: PackageRow) => {
    setEditingPkgId(pkg.id);
    setEditPkgName(pkg.name);
    setEditPkgPosts(String(pkg.post_quota));
    setEditPkgComments(String(pkg.comment_quota));
    setEditPkgPrice(String(pkg.price_cents / 100));
  };

  const handleSavePkg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkgId) return;
    setBusyPkgId(editingPkgId);
    setFeedback(null);
    const res = await updatePackageAction({
      id: editingPkgId,
      name: editPkgName,
      postQuota: Number(editPkgPosts),
      commentQuota: Number(editPkgComments),
      priceDollars: Number(editPkgPrice),
    });
    setBusyPkgId(null);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error.message });
      return;
    }
    setFeedback({ type: "success", text: "Plan updated." });
    setEditingPkgId(null);
  };

  const activePackages = packages.filter((p) => p.is_active);
  const totalPages = Math.max(1, Math.ceil(orders.total / orders.pageSize));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Packages &amp; Orders
          </h1>
          <p className="text-sm text-muted">
            Manage plans &amp; pricing (hidden from clients) and create orders
            that spin up projects with quotas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setShowNewPkg((v) => !v);
              setShowNewOrder(false);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New plan
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setShowNewOrder((v) => !v);
              setShowNewPkg(false);
            }}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            New order &amp; project
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              : "rounded-[var(--radius)] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {showNewPkg ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Package Plan</CardTitle>
            <CardDescription>
              Clients see only the plan name and quotas—never the price.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={pkgAction} className="grid gap-4 sm:grid-cols-4">
              {pkgState && !pkgState.ok ? (
                <div
                  role="alert"
                  className="sm:col-span-4 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                >
                  {pkgState.error.message}
                </div>
              ) : null}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pkg-name">Plan name *</Label>
                <Input
                  id="pkg-name"
                  name="name"
                  required
                  placeholder="Pro 25/10"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pkg-posts">Post quota *</Label>
                <Input
                  id="pkg-posts"
                  name="postQuota"
                  type="number"
                  min={0}
                  required
                  defaultValue={10}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pkg-comments">Comment quota *</Label>
                <Input
                  id="pkg-comments"
                  name="commentQuota"
                  type="number"
                  min={0}
                  required
                  defaultValue={25}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pkg-price">Price (USD) *</Label>
                <Input
                  id="pkg-price"
                  name="priceDollars"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  defaultValue={1400}
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowNewPkg(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingPkg}>
                  {isSavingPkg ? "Saving..." : "Save plan"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {showNewOrder ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Order &amp; Initialize Project</CardTitle>
            <CardDescription>
              Quotas are snapshotted from the selected package at creation time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={orderAction} className="grid gap-4 sm:grid-cols-2">
              {orderState && !orderState.ok ? (
                <div
                  role="alert"
                  className="sm:col-span-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                >
                  {orderState.error.message}
                </div>
              ) : null}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-client">Client *</Label>
                <select
                  id="order-client"
                  name="clientId"
                  required
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="">Select client...</option>
                  {clientOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.company ? ` (${c.company})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-pkg">Package plan *</Label>
                <select
                  id="order-pkg"
                  name="packageId"
                  required
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="">Select package...</option>
                  {activePackages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.post_quota} posts, {p.comment_quota} comments —{" "}
                      {formatDollars(p.price_cents)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-source">Channel source</Label>
                <select
                  id="order-source"
                  name="source"
                  defaultValue="telegram"
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="telegram">Telegram</option>
                  <option value="bhw">BHW</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-payment">Payment status</Label>
                <select
                  id="order-payment"
                  name="paymentStatus"
                  defaultValue="paid"
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-brand">Brand name *</Label>
                <Input
                  id="order-brand"
                  name="brandName"
                  required
                  placeholder="Acme SaaS"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-subreddits">
                  Target subreddits (comma-separated)
                </Label>
                <Input
                  id="order-subreddits"
                  name="targetSubreddits"
                  placeholder="r/saas, r/startups"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-keywords">
                  Keywords (comma-separated)
                </Label>
                <Input
                  id="order-keywords"
                  name="keywords"
                  placeholder="crm, workflow automation"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-goals">Campaign goals</Label>
                <Input
                  id="order-goals"
                  name="goals"
                  placeholder="Organic awareness & product feedback"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="order-dos">Dos &amp; Don&apos;ts</Label>
                <textarea
                  id="order-dos"
                  name="dosAndDonts"
                  rows={3}
                  placeholder="Always disclose partnership. Never mention competitor pricing..."
                  className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowNewOrder(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingOrder}>
                  {isSavingOrder ? "Creating..." : "Create order & project"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Packages Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            Plans &amp; Pricing
          </CardTitle>
        </CardHeader>
        <CardContent>
          {packages.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              No package plans created yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Plan Name</th>
                    <th className="py-3 pr-4 font-medium">Posts</th>
                    <th className="py-3 pr-4 font-medium">Comments</th>
                    <th className="py-3 pr-4 font-medium">Price (Admin Only)</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {packages.map((pkg) => (
                    <React.Fragment key={pkg.id}>
                      <tr>
                        <td className="py-3 pr-4 font-medium">{pkg.name}</td>
                        <td className="py-3 pr-4">{pkg.post_quota}</td>
                        <td className="py-3 pr-4">{pkg.comment_quota}</td>
                        <td className="py-3 pr-4 font-medium">
                          {formatDollars(pkg.price_cents)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={pkg.is_active ? "success" : "neutral"}>
                            {pkg.is_active ? "Active" : "Archived"}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyPkgId === pkg.id}
                              onClick={() =>
                                editingPkgId === pkg.id
                                  ? setEditingPkgId(null)
                                  : startEditPkg(pkg)
                              }
                            >
                              {editingPkgId === pkg.id ? "Close" : "Edit"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyPkgId === pkg.id}
                              onClick={async () => {
                                const res = await togglePackageActiveAction({
                                  id: pkg.id,
                                  isActive: !pkg.is_active,
                                });
                                setFeedback(
                                  res.ok
                                    ? {
                                        type: "success",
                                        text: "Package status updated.",
                                      }
                                    : { type: "error", text: res.error.message }
                                );
                              }}
                            >
                              {pkg.is_active ? "Archive" : "Activate"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                      {editingPkgId === pkg.id ? (
                        <tr>
                          <td colSpan={6} className="bg-background/60 p-4">
                            <form
                              onSubmit={handleSavePkg}
                              className="grid gap-3 sm:grid-cols-5 sm:items-end"
                            >
                              <div className="flex flex-col gap-1.5">
                                <Label htmlFor={`edit-pkg-name-${pkg.id}`}>
                                  Plan name *
                                </Label>
                                <Input
                                  id={`edit-pkg-name-${pkg.id}`}
                                  value={editPkgName}
                                  onChange={(e) => setEditPkgName(e.target.value)}
                                  required
                                />
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <Label htmlFor={`edit-pkg-posts-${pkg.id}`}>
                                  Posts *
                                </Label>
                                <Input
                                  id={`edit-pkg-posts-${pkg.id}`}
                                  type="number"
                                  min={0}
                                  value={editPkgPosts}
                                  onChange={(e) => setEditPkgPosts(e.target.value)}
                                  required
                                />
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <Label htmlFor={`edit-pkg-comments-${pkg.id}`}>
                                  Comments *
                                </Label>
                                <Input
                                  id={`edit-pkg-comments-${pkg.id}`}
                                  type="number"
                                  min={0}
                                  value={editPkgComments}
                                  onChange={(e) =>
                                    setEditPkgComments(e.target.value)
                                  }
                                  required
                                />
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <Label htmlFor={`edit-pkg-price-${pkg.id}`}>
                                  Price (USD) *
                                </Label>
                                <Input
                                  id={`edit-pkg-price-${pkg.id}`}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={editPkgPrice}
                                  onChange={(e) => setEditPkgPrice(e.target.value)}
                                  required
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => setEditingPkgId(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="submit"
                                  disabled={busyPkgId === pkg.id}
                                >
                                  {busyPkgId === pkg.id ? "Saving..." : "Save"}
                                </Button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders ({orders.total})</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              No orders yet. Click &ldquo;New order &amp; project&rdquo; to
              create one.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Client</th>
                    <th className="py-3 pr-4 font-medium">Plan &amp; Quotas</th>
                    <th className="py-3 pr-4 font-medium">Source</th>
                    <th className="py-3 pr-4 font-medium">Payment</th>
                    <th className="py-3 text-right font-medium">Project</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.items.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{o.client_name}</div>
                        {o.brand_name ? (
                          <div className="text-xs text-muted">
                            {o.brand_name}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{o.package_name}</div>
                        <div className="text-xs text-muted">
                          {o.post_quota} posts · {o.comment_quota} comments
                        </div>
                      </td>
                      <td className="py-3 pr-4 uppercase text-xs text-muted">
                        {o.source}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <Badge variant={paymentBadgeVariant[o.payment_status]}>
                            {o.payment_status}
                          </Badge>
                          <select
                            aria-label={`Payment status for ${o.brand_name ?? o.id}`}
                            value={o.payment_status}
                            onChange={async (e) => {
                              const res = await updateOrderPaymentAction({
                                orderId: o.id,
                                paymentStatus: e.target.value,
                              });
                              setFeedback(
                                res.ok
                                  ? {
                                      type: "success",
                                      text: "Payment status updated.",
                                    }
                                  : { type: "error", text: res.error.message }
                              );
                            }}
                            className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                          >
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="refunded">Refunded</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        {o.project_id ? (
                          <Link
                            href={`/admin/projects/${o.project_id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            Open project
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
              <span>
                Page {orders.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={orders.page <= 1}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("page", String(orders.page - 1));
                    router.push(`/admin/packages?${params.toString()}`);
                  }}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={orders.page >= totalPages}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("page", String(orders.page + 1));
                    router.push(`/admin/packages?${params.toString()}`);
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
