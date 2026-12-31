import { requireRole } from "@/features/auth/session";
import { listUserNotifications } from "@/features/notifications/queries";
import { NotificationsList } from "@/features/notifications/components/notifications-list";


export default async function ClientNotificationsPage() {
  const { userId } = await requireRole("client");
  const data = await listUserNotifications(userId, { page: 1, pageSize: 30 });

  return (
    <NotificationsList items={data.items} unreadCount={data.unreadCount} />
  );
}
