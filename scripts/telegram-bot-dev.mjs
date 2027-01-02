import fs from "node:fs";
import path from "node:path";

const CHECK_ONLY = process.argv.includes("--check");
const SETUP_PROFILE = process.argv.includes("--setup-profile");

function loadEnv() {
  const envPath = path.resolve(".env");
  const env = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    env[t.slice(0, i).trim()] = v;
  }
  return env;
}

const env = loadEnv();
const token = env.TELEGRAM_BOT_TOKEN;
const webhookSecret = env.TELEGRAM_WEBHOOK_SECRET || "";
const appUrl = (env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

if (!token) {
  console.error("Missing TELEGRAM_BOT_TOKEN in .env");
  process.exit(1);
}

const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
const me = await meRes.json();
if (!me.ok) {
  console.error("Telegram getMe failed:", me.description || me);
  process.exit(1);
}

console.log(
  `Connected to Telegram bot @${me.result.username} (${me.result.first_name})`
);
console.log(`Bot URL: https://t.me/${me.result.username}`);

if (SETUP_PROFILE) {
  await fetch(`https://api.telegram.org/bot${token}/setMyShortDescription`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      short_description:
        "🐺 RedditOps Checkout Bot — Pay orders, verify invoices & get instant portal access.",
    }),
  });
  await fetch(`https://api.telegram.org/bot${token}/setMyDescription`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      description:
        "🐺 RedditOps — Aged Reddit Posts & Comments\n\n" +
        "🔥 What we deliver:\n" +
        "• Custom Reddit Posts ($49) & Comments ($39)\n" +
        "• Published manually from aged 5–11 yr profiles\n" +
        "• Fixed pricing · 24h turnaround · Full transparency\n\n" +
        "⚡ How to pay here:\n" +
        "1️⃣ Tap Start below\n" +
        "2️⃣ Send your Order ID (ZW-...)\n" +
        "3️⃣ Complete payment & receive your portal login instantly!",
    }),
  });
  await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      commands: [{ command: "start", description: "🚀 Start & enter your Order ID" }],
    }),
  });
  console.log("Updated Telegram bot description, short description, and commands.");
  process.exit(0);
}

if (CHECK_ONLY) {
  process.exit(0);
}

// Clear any previous webhook so long polling works locally
await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`);

console.log(`Forwarding updates to ${appUrl}/api/telegram/webhook ...`);
console.log("Press Ctrl+C to stop.\n");

let offset = 0;

while (true) {
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`
    );
    const data = await res.json();
    if (data.ok && Array.isArray(data.result)) {
      for (const update of data.result) {
        offset = update.update_id + 1;
        const headers = { "Content-Type": "application/json" };
        if (webhookSecret) {
          headers["x-telegram-bot-api-secret-token"] = webhookSecret;
        }
        const fwd = await fetch(`${appUrl}/api/telegram/webhook`, {
          method: "POST",
          headers,
          body: JSON.stringify(update),
        });
        if (!fwd.ok) {
          console.error(
            `Webhook forward error (${fwd.status}) for update ${update.update_id}`
          );
        }
      }
    }
  } catch (err) {
    console.error("Polling error:", err instanceof Error ? err.message : err);
    await new Promise((r) => setTimeout(r, 2000));
  }
}
