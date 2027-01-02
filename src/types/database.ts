export type UserRole = "admin" | "client";
export type OrderSource = "telegram" | "bhw" | "other";
export type PaymentStatus = "pending" | "paid" | "refunded" | "cancelled";
export type ProjectStatus = "active" | "paused" | "completed" | "archived";
export type ContributorStatus = "active" | "in_use" | "paused" | "suspended";
export type BrandAccountStatus = "active" | "paused" | "suspended";
export type DeliverableType = "post" | "comment";
export type PublisherType = "contributor" | "brand_account";
export type DeliverableStatus =
  | "queued"
  | "drafting"
  | "client_review"
  | "approved"
  | "published"
  | "changes_requested"
  | "removed"
  | "cancelled";

export interface ProfileRow {
  id: string;
  name: string;
  username?: string | null;
  role: UserRole;
  company: string | null;
  telegram_handle: string | null;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface PackageRow {
  id: string;
  name: string;
  post_quota: number;
  comment_quota: number;
  price_cents: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  client_id: string;
  package_id: string;
  package_name: string;
  post_quota: number;
  comment_quota: number;
  source: OrderSource;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  client_id: string;
  order_id: string;
  brand_name: string;
  goals: string | null;
  target_subreddits: string[];
  keywords: string[];
  dos_and_donts: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ContributorRow {
  id: string;
  name: string;
  contact: string | null;
  reddit_username: string;
  status: ContributorStatus;
  notes: string | null;
  account_age_years?: number | null;
  karma?: number | null;
  niche?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicOrderRow {
  id: string;
  order_code: string;
  package_id: string | null;
  plan_name: string;
  post_count: number;
  comment_count: number;
  unit_post_price_cents: number;
  unit_comment_price_cents: number;
  total_cents: number;
  contact_handle: string | null;
  website: string | null;
  preferred_subreddits: string | null;
  notes: string | null;
  payment_method: "cryptomus" | "telegram";
  payment_status: "pending" | "paid" | "cancelled";
  cryptomus_url: string | null;
  username?: string | null;
  customer_email?: string | null;
  telegram_handle?: string | null;
  paid_via?: "cryptomus" | "telegram" | null;
  provisioned_client_id?: string | null;
  provisioned_project_id?: string | null;
  setup_token?: string | null;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrandAccountRow {
  id: string;
  client_id: string;
  reddit_username: string;
  status: BrandAccountStatus;
  created_at: string;
  updated_at: string;
}

export interface AssignmentRow {
  id: string;
  project_id: string;
  contributor_id: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectBrandAccountRow {
  id: string;
  project_id: string;
  brand_account_id: string;
  created_at: string;
  updated_at: string;
}

export interface DeliverableRow {
  id: string;
  project_id: string;
  type: DeliverableType;
  subreddit: string;
  draft: string | null;
  disclosure_text: string | null;
  publisher_type: PublisherType;
  contributor_id: string | null;
  brand_account_id: string | null;
  status: DeliverableStatus;
  due_date: string | null;
  live_url: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliverableEventRow {
  id: string;
  deliverable_id: string;
  actor_id: string | null;
  from_status: string | null;
  to_status: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  project_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InternalNoteRow {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ProjectQuotaSummary {
  post_quota: number;
  posts_used: number;
  posts_published: number;
  comment_quota: number;
  comments_used: number;
  comments_published: number;
}
