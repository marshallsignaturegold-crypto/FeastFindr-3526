import { useEffect } from "react";
import { Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, UserPlus, MessageCircle, Bell } from "lucide-react";
import { client, orpc } from "../lib/api";
import { useSession, authModal } from "../lib/session";
import { timeAgo } from "../lib/format";
import { Layout } from "../components/layout";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";

const ICONS = {
  like: { icon: Heart, color: "text-[var(--like)]", verb: "liked your pin" },
  follow: { icon: UserPlus, color: "text-primary", verb: "started following you" },
  comment: { icon: MessageCircle, color: "text-blue-500", verb: "commented on your pin" },
} as const;

export default function Notifications() {
  const { isAuthed } = useSession();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ ...orpc.notifications.list.queryOptions(), enabled: isAuthed });

  useEffect(() => {
    if (!isAuthed) return;
    client.notifications.markAllRead().then(() => {
      qc.invalidateQueries({ queryKey: orpc.notifications.unreadCount.queryOptions().queryKey });
    });
  }, [isAuthed]);

  if (!isAuthed)
    return (
      <Layout>
        <div className="flex flex-col items-center gap-3 py-32 text-center">
          <Bell className="size-10 text-muted-foreground/50" />
          <p className="text-muted-foreground">Sign in to see your notifications.</p>
          <Button onClick={() => authModal.open()} className="rounded-full">Sign in</Button>
        </div>
      </Layout>
    );

  return (
    <Layout>
      <h1 className="mb-6 font-display text-3xl font-semibold">Notifications</h1>
      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      <div className="space-y-1">
        {data?.map((n) => {
          const meta = ICONS[n.type as keyof typeof ICONS] ?? ICONS.like;
          const inner = (
            <div className={`flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-accent ${!n.read ? "bg-secondary/50" : ""}`}>
              <div className="relative">
                <Avatar name={n.actorName} image={n.actorImage} seed={n.actorId} size={44} />
                <div className={`absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-background ${meta.color}`}>
                  <meta.icon className="size-3 fill-current" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold">{n.actorName}</span>{" "}
                  <span className="text-muted-foreground">{meta.verb}</span>
                </p>
                <p className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" />}
            </div>
          );
          return n.pinId ? (
            <Link key={n.id} href={`/pin/${n.pinId}`}>{inner}</Link>
          ) : (
            <Link key={n.id} href={`/u/${n.actorUsername ?? n.actorId}`}>{inner}</Link>
          );
        })}
        {data?.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-24 text-center">
            <Bell className="size-10 text-muted-foreground/50" />
            <p className="text-muted-foreground">No notifications yet.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
