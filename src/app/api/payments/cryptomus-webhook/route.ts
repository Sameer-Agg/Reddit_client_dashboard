import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fulfillPaidPublicOrder } from "@/features/store/provisioning";

/**
 * Cryptomus payment webhook.
 * Verifies MD5(base64(json_without_sign) + apiKey) === body.sign, then provisions account.
 */
export async function POST(request: Request) {
  const apiKey = process.env.CRYPTOMUS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const rawBody = await request.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const receivedSign = String(parsed.sign ?? "");
  const payloadCopy = { ...parsed };
  delete payloadCopy.sign;
  const expectedSign = crypto
    .createHash("md5")
    .update(Buffer.from(JSON.stringify(payloadCopy)).toString("base64") + apiKey)
    .digest("hex");

  if (!receivedSign || receivedSign !== expectedSign) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const status = String(parsed.status ?? "").toLowerCase();
  const orderCode = String(parsed.order_id ?? "");
  if (!orderCode) {
    return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
  }

  if (status === "paid" || status === "paid_over") {
    await fulfillPaidPublicOrder({
      orderCode,
      paidVia: "cryptomus",
    });
  }

  return NextResponse.json({ ok: true });
}
