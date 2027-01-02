"use client";

import * as React from "react";
import { ShoppingCart } from "lucide-react";
import { updatePublicOrderStatusAction } from "@/features/store/actions";
import type { PublicOrderRow } from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const statusVariant: Record<PublicOrderRow["payment_status"], BadgeVariant> = {
  paid: "success",
  pending: "warning",
  cancelled: "danger",
};

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function AdminPublicOrders({
  orders,
}: {
  orders: PublicOrderRow[];
}) {
  const [feedback, setFeedback] = React.useState<string | null>(null);

  return (
    <Card className="mx-auto mt-6 max-w-6xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-primary" aria-hidden="true" />
          Public Storefront Orders ({orders.length})
        </CardTitle>
        <CardDescription>
          Orders generated from the public <code>/order</code> page (Cryptomus
          &amp; Telegram).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {feedback ? (
          <p className="mb-3 text-xs font-medium text-success">{feedback}</p>
        ) : null}

        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No storefront orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="py-3 pr-4 font-medium">Order ID</th>
                  <th className="py-3 pr-4 font-medium">Plan &amp; Items</th>
                  <th className="py-3 pr-4 font-medium">Total</th>
                  <th className="py-3 pr-4 font-medium">Contact</th>
                  <th className="py-3 text-right font-medium">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold">
                      {o.order_code}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{o.plan_name}</div>
                      <div className="text-xs text-muted">
                        {o.post_count} posts · {o.comment_count} comments
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-semibold">
                      {formatUsd(o.total_cents)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted">
                      <div>{o.contact_handle || "—"}</div>
                      {o.website ? <div>{o.website}</div> : null}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Badge variant={statusVariant[o.payment_status]}>
                          {o.payment_status}
                        </Badge>
                        <select
                          aria-label={`Payment status for ${o.order_code}`}
                          value={o.payment_status}
                          onChange={async (e) => {
                            const res = await updatePublicOrderStatusAction({
                              id: o.id,
                              paymentStatus: e.target.value,
                            });
                            if (res.ok) {
                              setFeedback(
                                `Updated ${o.order_code} to ${e.target.value}.`
                              );
                            }
                          }}
                          className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
