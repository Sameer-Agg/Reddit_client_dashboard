import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  cleanupExpiredPublicOrders,
  fulfillPaidPublicOrder,
} from "@/features/store/provisioning";
import type { PublicOrderRow } from "@/types/database";

async function sendTelegramMessage(params: {
  botToken: string;
  chatId: number | string;
  text: string;
  replyMarkup?: Record<string, unknown>;
}) {
  await fetch(`https://api.telegram.org/bot${params.botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: params.chatId,
      text: params.text,
      parse_mode: "HTML",
      ...(params.replyMarkup ? { reply_markup: params.replyMarkup } : {}),
    }),
  });
}

async function sendTelegramWelcomePhoto(params: {
  botToken: string;
  chatId: number | string;
  caption: string;
  replyMarkup?: Record<string, unknown>;
}) {
  const logoPath = path.join(process.cwd(), "public", "brand-logo.png");
  if (!fs.existsSync(logoPath)) {
    await sendTelegramMessage({
      botToken: params.botToken,
      chatId: params.chatId,
      text: params.caption,
      replyMarkup: params.replyMarkup,
    });
    return;
  }

  const form = new FormData();
  form.append("chat_id", String(params.chatId));
  form.append("caption", params.caption);
  form.append("parse_mode", "HTML");
  if (params.replyMarkup) {
    form.append("reply_markup", JSON.stringify(params.replyMarkup));
  }
  const bytes = fs.readFileSync(logoPath);
  form.append(
    "photo",
    new Blob([bytes], { type: "image/png" }),
    "redditops-logo.png"
  );

  const res = await fetch(
    `https://api.telegram.org/bot${params.botToken}/sendPhoto`,
    { method: "POST", body: form }
  );

  if (!res.ok) {
    await sendTelegramMessage({
      botToken: params.botToken,
      chatId: params.chatId,
      text: params.caption,
      replyMarkup: params.replyMarkup,
    });
  }
}

function getContactButton(): {
  text: string;
  url: string;
} {
  const contactUrl =
    process.env.TELEGRAM_CONTACT_URL?.trim() || "https://t.me/ZenWolfSupport";
  return { text: "💬 Contact Us", url: contactUrl };
}

function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/**
 * Telegram Bot Webhook:
 * - /start (no code) sends brand image + welcome description and asks for Order ID + Contact Us button
 * - /start <orderCode> or pasting an Order ID shows the invoice, payment buttons, and Contact Us
 * - When paid, provisions the client account and sends Login URL + Username + Temp Password
 */
export async function POST(request: Request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json(
      { ok: false, error: "Bot token missing" },
      { status: 500 }
    );
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret) {
    const headerSecret = request.headers.get("x-telegram-bot-api-secret-token");
    if (headerSecret !== secret) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
  }

  const update = (await request.json().catch(() => null)) as {
    message?: { chat?: { id: number }; text?: string };
    callback_query?: {
      id: string;
      data?: string;
      message?: { chat?: { id: number } };
    };
  } | null;

  if (!update) {
    return NextResponse.json({ ok: true });
  }

  await cleanupExpiredPublicOrders();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const mockEnabled = process.env.MOCK_PAYMENT_ENABLED === "true";

  // Handle inline button callbacks
  if (update.callback_query?.data) {
    const chatId = update.callback_query.message?.chat?.id;
    const data = update.callback_query.data;

    await fetch(
      `https://api.telegram.org/bot${botToken}/answerCallbackQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: update.callback_query.id }),
      }
    );

    if (data === "contact_us" && chatId) {
      const contactUrl = process.env.TELEGRAM_CONTACT_URL?.trim();
      await sendTelegramMessage({
        botToken,
        chatId,
        text: contactUrl
          ? `💬 <b>Support Contact:</b> ${contactUrl}`
          : "💬 <b>Support Contact</b>\n\nOur support handle is being linked here shortly. In the meantime, include your Order ID when messaging us.",
      });
      return NextResponse.json({ ok: true });
    }

    if (data.startsWith("mock_pay:") && chatId) {
      if (!mockEnabled) {
        await sendTelegramMessage({
          botToken,
          chatId,
          text: "Mock payments are disabled in this environment.",
        });
        return NextResponse.json({ ok: true });
      }

      const orderCode = data.replace("mock_pay:", "").trim();
      try {
        const fulfilled = await fulfillPaidPublicOrder({
          orderCode,
          paidVia: "telegram",
        });
        await sendTelegramMessage({
          botToken,
          chatId,
          text:
            `✅ <b>Payment Confirmed!</b>\n\n` +
            `<b>Order ID:</b> <code>${fulfilled.orderCode}</code>\n` +
            `<b>Login URL:</b> ${appUrl}/login\n` +
            `<b>Username:</b> <code>${fulfilled.username}</code>\n` +
            `<b>Temporary Password:</b> <code>${fulfilled.tempPassword}</code>\n\n` +
            `Sign in at the link above and set your new password to access your dashboard.`,
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Could not process order.";
        await sendTelegramMessage({
          botToken,
          chatId,
          text: `⚠️ ${msg}`,
        });
      }
    }

    return NextResponse.json({ ok: true });
  }

  // Handle text messages (/start, /start <orderCode>, or Order ID)
  const chatId = update.message?.chat?.id;
  const text = (update.message?.text || "").trim();
  if (!chatId || !text) {
    return NextResponse.json({ ok: true });
  }

  let orderCode = "";
  if (text.startsWith("/start")) {
    orderCode = text.replace(/^\/start\s*/i, "").trim();
  } else if (/^(ZW|KL)-/i.test(text)) {
    orderCode = text.toUpperCase();
  }

  // Bare /start or unrecognized text -> send logo + description + ask for Order ID + Contact Us
  if (!orderCode) {
    const caption =
      `🐺 <b>Welcome to RedditOps Checkout!</b>\n\n` +
      `🔥 <b>Custom Reddit Posts ($49)</b> &amp; <b>Comments ($39)</b>\n` +
      `⏳ Aged 5–11 yr profiles · ⚡ 24h turnaround · 🔒 Fixed pricing\n\n` +
      `📩 <b>Reply with your Order ID</b> (e.g. <code>ZW-2027-XXXXXX</code>) to pull up your invoice and complete payment.\n\n` +
      `🛒 Don't have an Order ID yet? Create one at ${appUrl}/order`;

    const buttons: Array<
      Array<{ text: string; url?: string; callback_data?: string }>
    > = [];
    if (appUrl.startsWith("https://")) {
      buttons.push([{ text: "🛒 Create Order", url: `${appUrl}/order` }]);
    }
    buttons.push([getContactButton()]);

    await sendTelegramWelcomePhoto({
      botToken,
      chatId,
      caption,
      replyMarkup: { inline_keyboard: buttons },
    });
    return NextResponse.json({ ok: true });
  }

  const admin = createSupabaseAdminClient();
  const { data: order } = await admin
    .from("public_orders")
    .select("*")
    .eq("order_code", orderCode)
    .maybeSingle<PublicOrderRow>();

  if (!order) {
    await sendTelegramMessage({
      botToken,
      chatId,
      text:
        `❌ Order <code>${orderCode}</code> was not found or expired after 25 minutes.\n\n` +
        `Please check the Order ID and send it again, or generate a new order at ${appUrl}/order.`,
      replyMarkup: { inline_keyboard: [[getContactButton()]] },
    });
    return NextResponse.json({ ok: true });
  }

  if (order.payment_status === "paid") {
    const fulfilled = await fulfillPaidPublicOrder({
      orderCode: order.order_code,
      paidVia: "telegram",
    });
    await sendTelegramMessage({
      botToken,
      chatId,
      text:
        `✅ <b>Order Already Paid</b>\n\n` +
        `<b>Login URL:</b> ${appUrl}/login\n` +
        `<b>Username:</b> <code>${fulfilled.username}</code>\n` +
        `<b>Temporary Password:</b> <code>${fulfilled.tempPassword}</code>`,
      replyMarkup: { inline_keyboard: [[getContactButton()]] },
    });
    return NextResponse.json({ ok: true });
  }

  const inlineKeyboard: Array<
    Array<{ text: string; url?: string; callback_data?: string }>
  > = [];
  if (order.cryptomus_url) {
    inlineKeyboard.push([
      {
        text: `Pay ${formatUsd(order.total_cents)} via Cryptomus`,
        url: order.cryptomus_url,
      },
    ]);
  }
  if (mockEnabled) {
    inlineKeyboard.push([
      {
        text: "✅ Simulate Paid (Test Mode)",
        callback_data: `mock_pay:${order.order_code}`,
      },
    ]);
  }
  inlineKeyboard.push([getContactButton()]);

  await sendTelegramMessage({
    botToken,
    chatId,
    text:
      `🧾 <b>Order Invoice: ${order.order_code}</b>\n\n` +
      `<b>Username:</b> <code>${order.username ?? "—"}</code>\n` +
      `<b>Plan:</b> ${order.plan_name}\n` +
      `<b>Items:</b> ${order.post_count} Posts · ${order.comment_count} Comments\n` +
      `<b>Total:</b> <b>${formatUsd(order.total_cents)}</b>\n\n` +
      `Complete payment within 25 minutes. Once paid, you'll receive your login link, username, and temporary password here.`,
    replyMarkup: { inline_keyboard: inlineKeyboard },
  });

  return NextResponse.json({ ok: true });
}
