import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BrandAccountRow } from "@/types/database";


export default async function ClientProfilePage() {
  const { userId, email, profile } = await requireRole("client");

  const admin = createSupabaseAdminClient();
  const { data: brandAccounts } = await admin
    .from("brand_accounts")
    .select("*")
    .eq("client_id", userId)
    .order("created_at", { ascending: false });

  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted">
          Your account details and registered official Reddit brand accounts.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs text-muted">Name</p>
            <p className="font-medium">{profile.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Email</p>
            <p className="font-medium">{email}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Company</p>
            <p className="font-medium">{profile.company || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Telegram</p>
            <p className="font-medium">{profile.telegram_handle || "—"}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Official Brand Accounts</CardTitle>
          <CardDescription>
            Reddit accounts owned by your brand that can be used for manual
            publishing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!brandAccounts || brandAccounts.length === 0 ? (
            <p className="text-sm text-muted">
              No brand accounts registered yet. Contact your agency admin to add
              one.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {(brandAccounts as BrandAccountRow[]).map((ba) => (
                <li
                  key={ba.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-mono text-xs">{ba.reddit_username}</span>
                  <Badge variant={ba.status === "active" ? "success" : "warning"}>
                    {ba.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
