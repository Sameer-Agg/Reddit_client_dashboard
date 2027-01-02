import { describe, expect, it } from "vitest";
import {
  generateResetTokenPair,
  hashResetToken,
  isResetTokenValid,
} from "@/features/auth/reset-tokens";

describe("one-time password reset tokens", () => {
  it("hashes raw tokens deterministically", () => {
    const now = new Date("2027-01-02T00:00:00.000Z");
    const pair = generateResetTokenPair(now);
    expect(pair.rawToken.length).toBeGreaterThan(20);
    expect(hashResetToken(pair.rawToken)).toBe(pair.tokenHash);
    expect(hashResetToken("different")).not.toBe(pair.tokenHash);
  });

  it("validates unused, unexpired tokens and rejects used or expired ones", () => {
    const now = new Date("2027-01-02T12:00:00.000Z");
    expect(
      isResetTokenValid(
        { used_at: null, expires_at: "2027-01-03T00:00:00.000Z" },
        now
      )
    ).toBe(true);

    expect(
      isResetTokenValid(
        {
          used_at: "2027-01-02T10:00:00.000Z",
          expires_at: "2027-01-03T00:00:00.000Z",
        },
        now
      )
    ).toBe(false);

    expect(
      isResetTokenValid(
        { used_at: null, expires_at: "2027-01-02T11:59:00.000Z" },
        now
      )
    ).toBe(false);
  });
});
