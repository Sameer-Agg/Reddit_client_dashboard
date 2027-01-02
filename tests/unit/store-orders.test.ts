import { describe, expect, it } from "vitest";
import {
  calculateCustomOrderTotalCents,
  formatUsd,
  generateOrderCode,
} from "@/features/store/pricing";
import { createPublicOrderSchema } from "@/features/store/schemas";

describe("store pricing & order schemas", () => {
  it("calculates custom post ($49) and comment ($39) totals accurately", () => {
    expect(
      calculateCustomOrderTotalCents({ postCount: 2, commentCount: 3 })
    ).toBe(2 * 4900 + 3 * 3900);
    expect(formatUsd(4900)).toBe("$49");
    expect(formatUsd(12350)).toBe("$123.50");
  });

  it("generates ZW-YYYY-XXXXXX order codes", () => {
    const code = generateOrderCode();
    expect(code).toMatch(/^ZW-\d{4}-[0-9A-F]{6}$/);
  });

  it("requires a valid username and at least 1 post/comment or a selected plan", () => {
    expect(
      createPublicOrderSchema.safeParse({
        username: "acme_founder",
        postCount: 0,
        commentCount: 0,
        packageId: "",
      }).success
    ).toBe(false);

    expect(
      createPublicOrderSchema.safeParse({
        username: "ab",
        postCount: 1,
        commentCount: 2,
      }).success
    ).toBe(false);

    expect(
      createPublicOrderSchema.safeParse({
        username: "acme_founder",
        postCount: 1,
        commentCount: 2,
        paymentMethod: "cryptomus",
      }).success
    ).toBe(true);
  });
});
