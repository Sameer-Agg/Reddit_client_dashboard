import { describe, expect, it } from "vitest";
import { computeProjectProgress, computeProgress } from "@/features/deliverables/progress";
import { buildIlikeOrFilter, sanitizeSearchTerm } from "@/lib/query";
import { updatePackageSchema, updateProjectPlanSchema } from "@/features/packages/schemas";
import { updatePublisherSchema } from "@/features/deliverables/schemas";

describe("project progress computation", () => {
  it("counts published, in-progress, awaiting review, and remaining slots", () => {
    const stats = computeProgress(
      4,
      [
        { type: "post", status: "published" },
        { type: "post", status: "published" },
        { type: "post", status: "client_review" },
        { type: "post", status: "drafting" },
        { type: "post", status: "removed" },
        { type: "post", status: "cancelled" },
        { type: "comment", status: "published" },
      ],
      "post"
    );

    expect(stats).toEqual({
      quota: 4,
      used: 4,
      published: 2,
      inProgress: 2,
      inReview: 1,
      remaining: 0,
      percent: 50,
    });
  });

  it("never exceeds 100% and handles zero quotas safely", () => {
    const zero = computeProgress(0, [{ type: "comment", status: "published" }], "comment");
    expect(zero.percent).toBe(0);
    expect(zero.remaining).toBe(0);

    const over = computeProgress(1, [{ type: "comment", status: "published" }], "comment");
    expect(over.percent).toBe(100);
  });

  it("splits posts and comments for a project", () => {
    const progress = computeProjectProgress(
      [
        { type: "post", status: "published" },
        { type: "comment", status: "queued" },
      ],
      5,
      15
    );
    expect(progress.posts.published).toBe(1);
    expect(progress.posts.remaining).toBe(4);
    expect(progress.comments.inProgress).toBe(1);
    expect(progress.comments.remaining).toBe(14);
  });
});

describe("search filter sanitization", () => {
  it("strips PostgREST grammar characters from search terms", () => {
    expect(sanitizeSearchTerm('acme,id.eq.1)("x')).toBe("acme id.eq.1 x");
    expect(buildIlikeOrFilter(["name", "company"], "  acme , ")).toBe(
      "name.ilike.%acme%,company.ilike.%acme%"
    );
    expect(buildIlikeOrFilter(["name"], "   ")).toBeNull();
  });
});

describe("plan and publisher update schemas", () => {
  const uuid = "11111111-1111-4111-8111-111111111111";

  it("validates package updates and project plan changes", () => {
    expect(
      updatePackageSchema.safeParse({
        id: uuid,
        name: "Growth+",
        postQuota: "12",
        commentQuota: "30",
        priceDollars: "1500",
      }).success
    ).toBe(true);

    expect(
      updatePackageSchema.safeParse({
        id: uuid,
        name: "Bad",
        postQuota: "-1",
        commentQuota: "10",
        priceDollars: "10",
      }).success
    ).toBe(false);

    expect(
      updateProjectPlanSchema.safeParse({
        projectId: uuid,
        packageId: uuid,
        postQuota: "10",
        commentQuota: "25",
      }).success
    ).toBe(true);
  });

  it("validates deliverable publisher reassignment", () => {
    expect(
      updatePublisherSchema.safeParse({
        deliverableId: uuid,
        projectId: uuid,
        publisherType: "brand_account",
        publisherId: uuid,
      }).success
    ).toBe(true);

    expect(
      updatePublisherSchema.safeParse({
        deliverableId: uuid,
        projectId: uuid,
        publisherType: "unknown",
        publisherId: uuid,
      }).success
    ).toBe(false);
  });
});
