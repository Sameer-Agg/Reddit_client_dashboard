import { describe, expect, it } from "vitest";
import {
  canMarkPublished,
  getNextStatuses,
  isValidStatusTransition,
} from "@/features/deliverables/status";

describe("deliverable status transitions", () => {
  it("allows valid forward and side transitions", () => {
    expect(isValidStatusTransition("queued", "drafting")).toBe(true);
    expect(isValidStatusTransition("drafting", "client_review")).toBe(true);
    expect(isValidStatusTransition("client_review", "approved")).toBe(true);
    expect(isValidStatusTransition("client_review", "changes_requested")).toBe(true);
    expect(isValidStatusTransition("approved", "published")).toBe(true);
    expect(isValidStatusTransition("published", "removed")).toBe(true);
    expect(isValidStatusTransition("cancelled", "queued")).toBe(true);
  });

  it("blocks invalid transitions such as skipping review or reviving removed", () => {
    expect(isValidStatusTransition("queued", "published")).toBe(false);
    expect(isValidStatusTransition("drafting", "published")).toBe(false);
    expect(isValidStatusTransition("removed", "queued")).toBe(false);
    expect(getNextStatuses("removed")).toEqual([]);
  });

  it("requires disclosure text and live URL before publishing", () => {
    expect(canMarkPublished({ disclosureText: "", liveUrl: "https://reddit.com/r/test/1" }).valid).toBe(false);
    expect(canMarkPublished({ disclosureText: "Paid partnership", liveUrl: "" }).valid).toBe(false);
    expect(
      canMarkPublished({
        disclosureText: "Paid brand partnership with Acme",
        liveUrl: "https://www.reddit.com/r/saas/comments/abc123/example",
      }).valid
    ).toBe(true);
  });
});
