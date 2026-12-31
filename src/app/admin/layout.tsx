import {
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  ScrollText,
  Users,
  UserCheck,
} from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { listUserNotifications } from "@/features/notifications/queries";
import { RealtimeNotificationToaster } from "@/features/notifications/components/realtime-notification-toaster";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId, profile, email } = await requireRole("admin");
  const { items, unreadCount } = await listUserNotifications(userId, {
    page: 1,
    pageSize: 8,
  });

  return (
    <AppShell
      title="RedditOps Admin"
      subtitle={profile.name}
      headerSlot={
        <RealtimeNotificationToaster
          userId={userId}
          initialUnreadCount={unreadCount}
          initialNotifications={items}
          notificationsHref="/admin"
        />
      }
      navItems={[
        {
          href: "/admin",
          label: "Dashboard",
          icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/admin/clients",
          label: "Clients",
          icon: <Users className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/admin/contributors",
          label: "Accounts",
          icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/admin/packages",
          label: "Packages & Orders",
          icon: <Package className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/admin/projects",
          label: "Projects",
          icon: <FileText className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/admin/audit-log",
          label: "Audit Log",
          icon: <ScrollText className="h-4 w-4" aria-hidden="true" />,
        },
      ]}
      footerSlot={
        <div className="flex flex-col gap-2">
          <p className="truncate text-xs text-white/75">{email}</p>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full border-white/25 bg-white/10 text-white hover:bg-white/20"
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
