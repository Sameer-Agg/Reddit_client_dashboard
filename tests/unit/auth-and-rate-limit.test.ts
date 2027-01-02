import { beforeEach, describe, expect, it } from "vitest";
import { changePasswordSchema, loginSchema } from "@/features/auth/schemas";
import { checkRateLimit, resetInMemoryRateLimits } from "@/lib/rate-limit";

describe("auth schemas", () => {
  it("validates login credentials (username or email)", () => {
    expect(
      loginSchema.safeParse({ email: "client@example.com", password: "secret" })
        .success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "acme_founder", password: "secret" })
        .success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "ab", password: "secret" })
        .success
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "client@example.com", password: "" })
        .success
    ).toBe(false);
  });

  it("enforces matching 8+ character passwords on change", () => {
    expect(
      changePasswordSchema.safeParse({
        password: "short",
        confirmPassword: "short",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        password: "strongpassword1",
        confirmPassword: "strongpassword2",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        password: "strongpassword1",
        confirmPassword: "strongpassword1",
      }).success
    ).toBe(true);
  });
});

describe("rate limiter", () => {
  beforeEach(() => {
    resetInMemoryRateLimits();
  });

  it("blocks requests once the window limit is exceeded", async () => {
    const key = "login:127.0.0.1:test@example.com";
    for (let i = 0; i < 3; i += 1) {
      const res = await checkRateLimit(key, 3, 60_000);
      expect(res.allowed).toBe(true);
    }
    const blocked = await checkRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
