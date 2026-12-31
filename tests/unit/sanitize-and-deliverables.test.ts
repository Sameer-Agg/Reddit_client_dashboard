import { describe, expect, it } from "vitest";
import { isSafeHttpUrl, sanitizePlainText } from "@/lib/sanitize";
import {
  clientReviewSchema,
  normalizeSubreddit,
  updateDeliverableSchema,
} from "@/features/deliverables/schemas";

describe("sanitization & deliverable schemas", () => {
  it("strips control characters and validates http/https URLs", () => {
    expect(sanitizePlainText("  hello\u0000world  ")).toBe("helloworld");
    expect(isSafeHttpUrl("https://www.reddit.com/r/saas/comments/1")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
  });

  it("normalizes subreddit names", () => {
    expect(normalizeSubreddit("saas")).toBe("r/saas");
    expect(normalizeSubreddit("/r/saas")).toBe("r/saas");
    expect(normalizeSubreddit("r/saas")).toBe("r/saas");
  });

  it("requires a feedback note when requesting changes", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(
      clientReviewSchema.safeParse({
        deliverableId: id,
        decision: "approved",
      }).success
    ).toBe(true);

    expect(
      clientReviewSchema.safeParse({
        deliverableId: id,
        decision: "changes_requested",
        note: "",
      }).success
    ).toBe(false);

    expect(
      clientReviewSchema.safeParse({
        deliverableId: id,
        decision: "changes_requested",
        note: "Please soften the CTA.",
      }).success
    ).toBe(true);
  });

  it("rejects unsafe liveUrl values in updateDeliverableSchema", () => {
    expect(
      updateDeliverableSchema.safeParse({
        deliverableId: "11111111-1111-4111-8111-111111111111",
        projectId: "22222222-2222-4222-8222-222222222222",
        subreddit: "r/saas",
        liveUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);
  });
});
