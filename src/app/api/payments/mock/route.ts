import { NextResponse } from "next/server";
import { z } from "zod";
import { fulfillPaidPublicOrder } from "@/features/store/provisioning";

const mockPaySchema = z.object({
  orderCode: z.string().trim().min(4),
  paidVia: z.enum(["cryptomus", "telegram"]),
});

/**
 * Test-only mock payment endpoint, gated strictly by MOCK_PAYMENT_ENABLED=true.
 */
export async function POST(request: Request) {
  if (process.env.MOCK_PAYMENT_ENABLED !== "true") {
    return NextResponse.json(
      { error: "Mock payments are disabled." },
      { status: 403 }
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = mockPaySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const result = await fulfillPaidPublicOrder({
      orderCode: parsed.data.orderCode,
      paidVia: parsed.data.paidVia,
    });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Mock payment failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
