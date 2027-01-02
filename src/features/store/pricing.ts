import crypto from "node:crypto";

export const UNIT_POST_PRICE_CENTS = 4900; // $49
export const UNIT_COMMENT_PRICE_CENTS = 3900; // $39

export const DEFAULT_TELEGRAM_URL = "https://t.me/";

/** Calculate server-verified total in cents for custom post/comment quantities. */
export function calculateCustomOrderTotalCents(input: {
  postCount: number;
  commentCount: number;
  unitPostPriceCents?: number;
  unitCommentPriceCents?: number;
}): number {
  const postRate = input.unitPostPriceCents ?? UNIT_POST_PRICE_CENTS;
  const commentRate = input.unitCommentPriceCents ?? UNIT_COMMENT_PRICE_CENTS;
  return input.postCount * postRate + input.commentCount * commentRate;
}

/** Format cents as USD string (e.g., 4900 -> "$49"). */
export function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Generate a human-friendly unique Order ID (e.g., ZW-2027-A3F9C2). */
export function generateOrderCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ZW-${year}-${suffix}`;
}
