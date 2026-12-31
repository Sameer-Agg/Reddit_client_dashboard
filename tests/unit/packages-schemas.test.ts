import { describe, expect, it } from "vitest";
import {
  createOrderWithProjectSchema,
  createPackageSchema,
  splitCommaList,
} from "@/features/packages/schemas";

describe("packages & orders schemas", () => {
  it("validates package creation with quotas and price", () => {
    expect(
      createPackageSchema.safeParse({
        name: "Enterprise",
        postQuota: "30",
        commentQuota: "100",
        priceDollars: "4500",
      }).success
    ).toBe(true);

    expect(
      createPackageSchema.safeParse({
        name: "Bad",
        postQuota: "-1",
        commentQuota: "10",
        priceDollars: "100",
      }).success
    ).toBe(false);
  });

  it("splits comma-separated subreddits and keywords cleanly", () => {
    expect(splitCommaList("r/saas, r/startups , , r/entrepreneur")).toEqual([
      "r/saas",
      "r/startups",
      "r/entrepreneur",
    ]);
    expect(splitCommaList("")).toEqual([]);
  });

  it("validates order + project creation input", () => {
    expect(
      createOrderWithProjectSchema.safeParse({
        clientId: "11111111-1111-4111-8111-111111111111",
        packageId: "22222222-2222-4222-8222-222222222222",
        source: "telegram",
        paymentStatus: "paid",
        brandName: "Acme AI",
        targetSubreddits: "r/saas, r/artificial",
      }).success
    ).toBe(true);
  });
});
