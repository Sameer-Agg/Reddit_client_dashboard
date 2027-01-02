import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const EXPORT_URL =
  process.env.REDDIT_EXPORT_URL ||
  "https://reddit-dashboad.vercel.app/api/export";

function loadEnv() {
  const env = {};
  for (const line of fs.readFileSync(path.resolve(".env"), "utf8").split(/\r?\n/)) {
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

function parseAge(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  const yMatch = s.match(/(\d+(?:\.\d+)?)\s*y/);
  if (yMatch) return Math.round(Number(yMatch[1]));
  const mMatch = s.match(/(\d+(?:\.\d+)?)\s*m/);
  if (mMatch) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function normalizeUsername(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  return s.startsWith("u/") ? s : `u/${s}`;
}

const env = loadEnv();
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const res = await fetch(EXPORT_URL);
if (!res.ok) {
  throw new Error(`Export API returned ${res.status}`);
}
const payload = await res.json();
const accounts = payload.accounts || [];

const { data: existing, error: fetchErr } = await sb
  .from("contributors")
  .select("id, name, reddit_username, status")
  .order("created_at", { ascending: true });
if (fetchErr) throw fetchErr;

const existingByLower = new Map();
let maxAccNum = 0;
for (const row of existing) {
  existingByLower.set((row.reddit_username || "").trim().toLowerCase(), row);
  const m = /^Acc-(\d+)$/i.exec((row.name || "").trim());
  if (m) maxAccNum = Math.max(maxAccNum, Number(m[1]));
}

let updated = 0;
let inserted = 0;
const toInsert = [];

for (const item of accounts) {
  const uname = normalizeUsername(item.username);
  if (!uname) continue;

  const live = String(item.status || "").trim().toLowerCase();
  const isSuspended =
    !item.is_active ||
    ["blocked", "locked", "suspended", "banned", "deactivated"].includes(live);
  const karma =
    item.karma !== null && item.karma !== undefined && Number.isFinite(Number(item.karma))
      ? Math.round(Number(item.karma))
      : null;
  const ageYears = parseAge(item.age);

  const found =
    existingByLower.get(uname.toLowerCase()) ||
    existingByLower.get(uname.replace(/^u\//i, "").toLowerCase());

  if (found) {
    // Preserve 'in_use' (Booked) status for active accounts
    const nextStatus = isSuspended
      ? "suspended"
      : found.status === "in_use"
        ? "in_use"
        : "active";

    const { error } = await sb
      .from("contributors")
      .update({
        reddit_username: uname,
        karma,
        account_age_years: ageYears,
        status: nextStatus,
      })
      .eq("id", found.id);
    if (!error) updated++;
  } else {
    maxAccNum += 1;
    toInsert.push({
      name: `Acc-${maxAccNum}`,
      reddit_username: uname,
      karma,
      account_age_years: ageYears,
      status: isSuspended ? "suspended" : "active",
    });
  }
}

if (toInsert.length > 0) {
  const { data: insData, error: insErr } = await sb
    .from("contributors")
    .insert(toInsert)
    .select("id");
  if (insErr) throw insErr;
  inserted = insData.length;
}

const { data: finalRows, error: finalErr } = await sb
  .from("contributors")
  .select("status, karma, account_age_years");
if (finalErr) throw finalErr;

const publicEligible = finalRows.filter(
  (r) => r.status !== "suspended" && r.karma !== null && r.account_age_years !== null
).length;

console.log({
  exportCount: accounts.length,
  updated,
  inserted,
  totalInDb: finalRows.length,
  publicEligibleWithAgeAndKarma: publicEligible,
  statusCounts: finalRows.reduce((m, r) => {
    m[r.status] = (m[r.status] || 0) + 1;
    return m;
  }, {}),
});
