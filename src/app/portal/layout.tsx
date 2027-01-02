import {
  FileUp,
  LayoutDashboard,
  LogOut,
  Shield,
  User,
} from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { listUserNotifications } from "@/features/notifications/queries";
import { RealtimeNotificationToaster } from "@/features/notifications/components/realtime-notification-toaster";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId, profile, email } = await requireRole("client");
  const hasRealEmail = Boolean(
    email && !email.endsWith("@clients.redditops.local")
  );
  const footerLabel = hasRealEmail ? email : profile.name;
  const { items, unreadCount } = await listUserNotifications(userId, {
    page: 1,
    pageSize: 8,
  });

  return (
    <AppShell
      title="RedditOps"
      subtitle={profile.company ?? profile.name}
      headerSlot={
        <RealtimeNotificationToaster
          userId={userId}
          initialUnreadCount={unreadCount}
          initialNotifications={items}
          notificationsHref="/portal/notifications"
        />
      }
      navItems={[
        {
          href: "/portal",
          label: "Dashboard",
          icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/accounts",
          label: "Assigned Accounts",
          icon: <Shield className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/tasks",
          label: "Progress",
          icon: <FileUp className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/profile",
          label: "Profile",
          icon: <User className="h-4 w-4" aria-hidden="true" />,
        },
      ]}
      footerSlot={
        <div className="flex flex-col gap-2">
          <p className="truncate text-xs text-muted">{footerLabel}</p>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </Button>
          </form>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
