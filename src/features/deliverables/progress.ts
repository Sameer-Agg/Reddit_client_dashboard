import type { DeliverableStatus, DeliverableType } from "@/types/database";

export interface DeliverableLike {
  type: DeliverableType;
  status: DeliverableStatus;
}

export interface ProgressStats {
  quota: number;
  /** Deliverables that still consume a package slot (not cancelled/removed). */
  used: number;
  published: number;
  /** Allocated deliverables that are not published yet (queued, drafting, in review, approved, changes requested). */
  inProgress: number;
  /** Deliverables waiting on the client to approve or request changes. */
  inReview: number;
  /** Package slots that have not been allocated to a deliverable yet. */
  remaining: number;
  /** Published progress as a percentage of the package quota (0-100). */
  percent: number;
}

export interface ProjectProgress {
  posts: ProgressStats;
  comments: ProgressStats;
}

/** Cancelled and removed deliverables do not consume package quota. */
export function isActiveDeliverableStatus(status: DeliverableStatus): boolean {
  return status !== "cancelled" && status !== "removed";
}

export function computeProgress(
  quota: number,
  items: DeliverableLike[],
  type: DeliverableType
): ProgressStats {
  const safeQuota = Math.max(0, Math.floor(quota));
  const relevant = items.filter(
    (item) => item.type === type && isActiveDeliverableStatus(item.status)
  );
  const used = relevant.length;
  const published = relevant.filter((item) => item.status === "published").length;
  const inReview = relevant.filter((item) => item.status === "client_review").length;

  return {
    quota: safeQuota,
    used,
    published,
    inProgress: Math.max(0, used - published),
    inReview,
    remaining: Math.max(0, safeQuota - used),
    percent:
      safeQuota > 0
        ? Math.min(100, Math.round((published / safeQuota) * 100))
        : 0,
  };
}

export function computeProjectProgress(
  deliverables: DeliverableLike[],
  postQuota: number,
  commentQuota: number
): ProjectProgress {
  return {
    posts: computeProgress(postQuota, deliverables, "post"),
    comments: computeProgress(commentQuota, deliverables, "comment"),
  };
}
