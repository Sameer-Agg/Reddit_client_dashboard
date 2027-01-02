import crypto from "node:crypto";

export const RESET_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateResetTokenPair(now = new Date()): {
  rawToken: string;
  tokenHash: string;
  expiresAt: string;
} {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  return {
    rawToken,
    tokenHash: hashResetToken(rawToken),
    expiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_MS).toISOString(),
  };
}

export function isResetTokenValid(
  row: { used_at: string | null; expires_at: string } | null | undefined,
  now = new Date()
): boolean {
  if (!row) return false;
  if (row.used_at) return false;
  const exp = new Date(row.expires_at).getTime();
  return Number.isFinite(exp) && exp > now.getTime();
}
