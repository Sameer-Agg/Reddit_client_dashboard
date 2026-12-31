import {
  Bell,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MessageSquare,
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
  const { items, unreadCount } = await listUserNotifications(userId, {
    page: 1,
    pageSize: 8,
  });

  return (
    <AppShell
      title="Client Portal"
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
          href: "/portal/deliverables",
          label: "Deliverables",
          icon: <FileCheck2 className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/chat",
          label: "Chat",
          icon: <MessageSquare className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/notifications",
          label: "Notifications",
          icon: <Bell className="h-4 w-4" aria-hidden="true" />,
        },
        {
          href: "/portal/profile",
          label: "Profile",
          icon: <User className="h-4 w-4" aria-hidden="true" />,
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
