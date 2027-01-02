import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Heart, Inbox, Mail, MessageCircle, UserPlus } from "lucide-react";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import {
  getNotificationInbox,
  markAllNotificationsRead,
  type CommunityNotification,
} from "@/lib/notifications";
import { toast } from "sonner";

function NotificationIcon({ kind }: { kind: string }) {
  if (kind === "love") return <Heart size={18} className="text-primary" />;
  if (kind === "comment") return <MessageCircle size={18} className="text-primary" />;
  if (kind === "follow") return <UserPlus size={18} className="text-primary" />;
  return <Bell size={18} className="text-primary" />;
}

function NotificationList({ items, empty }: { items: CommunityNotification[]; empty: string }) {
  if (items.length === 0) return <p className="py-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.href || "/"}
          className="flex gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-secondary/60"
        >
          <span className="mt-0.5 shrink-0"><NotificationIcon kind={item.kind} /></span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-heading font-bold text-foreground">{item.title}</span>
              <time className="text-xs text-muted-foreground" dateTime={item.created_at}>
                {new Date(item.created_at).toLocaleString()}
              </time>
            </span>
            <span className="mt-1 block break-words text-sm text-muted-foreground">{item.body}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function Notifications() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const inbox = useQuery({
    queryKey: ["notifications-inbox", user?.id],
    queryFn: getNotificationInbox,
    enabled: !!user,
  });
  const [markingStarted, setMarkingStarted] = useState(false);
  const markRead = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications-unread"] }),
    onError: (error: Error) => toast.error(error.message || "Couldn't mark your mail as read."),
  });

  useEffect(() => {
    if (!inbox.data || markingStarted) return;
    setMarkingStarted(true);
    if (inbox.data.unread.length > 0) markRead.mutate();
  }, [inbox.data, markingStarted, markRead]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <Bell className="text-primary" size={26} />
          <h1 className="font-heading text-2xl font-extrabold text-foreground">Notifications</h1>
        </div>
        {loading ? (
          <p className="text-muted-foreground">Loading notifications…</p>
        ) : !user ? (
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-muted-foreground">Sign in to see your notifications.</p>
            <Link to="/auth" className="mt-3 inline-block font-semibold text-primary">Sign In</Link>
          </div>
        ) : inbox.isPending ? (
          <p className="text-muted-foreground">Loading notifications…</p>
        ) : inbox.isError ? (
          <p role="alert" className="text-destructive">Couldn't load your notifications. Please refresh and try again.</p>
        ) : (
          <div className="space-y-8">
            <section aria-labelledby="new-mail-heading">
              <div className="mb-3 flex items-center gap-2">
                <Mail size={18} className="text-primary" />
                <h2 id="new-mail-heading" className="font-heading text-lg font-bold">New Mail</h2>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">New mail is marked as read when you open this page, and moves to Previous Mail on your next visit.</p>
              <NotificationList items={inbox.data.unread} empty="No new mail." />
            </section>
            <section aria-labelledby="previous-mail-heading">
              <div className="mb-3 flex items-center gap-2">
                <Inbox size={18} className="text-primary" />
                <h2 id="previous-mail-heading" className="font-heading text-lg font-bold">Previous Mail</h2>
              </div>
              <NotificationList items={inbox.data.previous} empty="No previous mail yet." />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
