import { describe, expect, it } from "vitest";
import {
  computeGuaranteeWindow,
  evaluateGuarantee,
  GUARANTEE_MS,
  isProjectReadyToReleaseUnusedAccounts,
} from "@/features/tasks/guarantee";

describe("7-day guarantee timer", () => {
  it("computes a 7-day window from the completion timestamp", () => {
    const start = new Date("2027-01-01T00:00:00.000Z");
    const win = computeGuaranteeWindow(start);
    expect(win.startedAt).toBe("2027-01-01T00:00:00.000Z");
    expect(new Date(win.expiresAt).getTime() - start.getTime()).toBe(GUARANTEE_MS);
  });

  it("reports active countdown before 7 days and expired after 7 days", () => {
    const expiresAt = "2027-01-08T00:00:00.000Z";
    const active = evaluateGuarantee({
      status: "completed",
      guaranteeExpiresAt: expiresAt,
      now: new Date("2027-01-05T12:00:00.000Z"),
    });
    expect(active.state).toBe("active");
    expect(active.label).toContain("2d 12h");

    const expired = evaluateGuarantee({
      status: "completed",
      guaranteeExpiresAt: expiresAt,
      now: new Date("2027-01-08T00:01:00.000Z"),
    });
    expect(expired.state).toBe("expired");
    expect(expired.label).toContain("Ended");
  });

  it("marks removals within 7 days as covered for redo and after 7 days as not covered", () => {
    const covered = evaluateGuarantee({
      status: "removed",
      guaranteeExpiresAt: "2027-01-08T00:00:00.000Z",
      removedWithinGuarantee: true,
      now: new Date("2027-01-04T00:00:00.000Z"),
    });
    expect(covered.state).toBe("removed_covered");

    const notCovered = evaluateGuarantee({
      status: "removed",
      guaranteeExpiresAt: "2027-01-08T00:00:00.000Z",
      removedWithinGuarantee: false,
      now: new Date("2027-01-09T00:00:00.000Z"),
    });
    expect(notCovered.state).toBe("expired");
  });

  it("only allows releasing unused accounts after all tasks are done and all 7-day timers expire", () => {
    const now = new Date("2027-01-10T00:00:00.000Z");

    expect(
      isProjectReadyToReleaseUnusedAccounts({
        tasks: [],
        now,
      })
    ).toBe(false);

    expect(
      isProjectReadyToReleaseUnusedAccounts({
        tasks: [
          { status: "completed", guarantee_expires_at: "2027-01-09T00:00:00.000Z" },
          { status: "in_progress", guarantee_expires_at: null },
        ],
        now,
      })
    ).toBe(false);

    expect(
      isProjectReadyToReleaseUnusedAccounts({
        tasks: [
          { status: "completed", guarantee_expires_at: "2027-01-12T00:00:00.000Z" },
        ],
        now,
      })
    ).toBe(false);

    expect(
      isProjectReadyToReleaseUnusedAccounts({
        tasks: [
          { status: "completed", guarantee_expires_at: "2027-01-09T00:00:00.000Z" },
          { status: "completed", guarantee_expires_at: "2027-01-08T00:00:00.000Z" },
        ],
        now,
      })
    ).toBe(true);
  });
});
