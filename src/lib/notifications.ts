import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CommunityNotification = Database["public"]["Tables"]["notifications"]["Row"];

export interface NotificationInbox {
  unread: CommunityNotification[];
  previous: CommunityNotification[];
}

export async function getUnreadNotificationCount(): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function getNotificationInbox(): Promise<NotificationInbox> {
  const [unread, previous] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("notifications")
      .select("*")
      .not("read_at", "is", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50),
  ]);
  if (unread.error) throw unread.error;
  if (previous.error) throw previous.error;
  return { unread: unread.data ?? [], previous: previous.data ?? [] };
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data, error } = await supabase.rpc("mark_all_notifications_read");
  if (error) throw error;
  return data ?? 0;
}
