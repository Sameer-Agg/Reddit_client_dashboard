import { describe, expect, it } from "vitest";
import { parseContributorsCsv } from "@/features/contributors/csv";
import { normalizeRedditUsername } from "@/features/contributors/schemas";

describe("contributors CSV parser & username normalizer", () => {
  it("normalizes Reddit usernames with u/ prefix", () => {
    expect(normalizeRedditUsername("tech_user")).toBe("u/tech_user");
    expect(normalizeRedditUsername("/u/tech_user")).toBe("u/tech_user");
    expect(normalizeRedditUsername("u/tech_user")).toBe("u/tech_user");
  });

  it("parses valid CSV rows including quoted fields and reports invalid rows", () => {
    const csv = [
      "name,contact,reddit_username,status,notes",
      'Alice,@alice_tg,alice_red,active,"SaaS, AI, and startups"',
      "Bob,@bob_tg,bob_red,invalid_status,Finance",
      "Charlie,@charlie_tg,u/charlie_red,paused,Gaming",
    ].join("\n");

    const result = parseContributorsCsv(csv);
    expect(result.validRows).toHaveLength(2);
    expect(result.validRows[0]).toEqual({
      name: "Alice",
      contact: "@alice_tg",
      reddit_username: "u/alice_red",
      status: "active",
      notes: "SaaS, AI, and startups",
    });
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.row).toBe(3);
  });
});
