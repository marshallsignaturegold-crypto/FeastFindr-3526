import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Users, Image as ImageIcon, MessageCircle, Layers, Trash2, ShieldCheck, Shield } from "lucide-react";
import { orpc, client } from "../lib/api";
import { useSession, authModal } from "../lib/session";
import { compact, timeAgo } from "../lib/format";
import { Layout } from "../components/layout";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { toast } from "../components/ui/toast";

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="rounded-2xl border p-5">
      <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div className="font-display text-3xl font-semibold">{compact(value)}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

type Tab = "pins" | "users";

export default function Admin() {
  const { user, isAuthed, isPending } = useSession();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("pins");
  const qc = useQueryClient();

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isPending && !isAuthed) { authModal.open(); navigate("/"); }
    else if (!isPending && isAuthed && !isAdmin) { navigate("/"); }
  }, [isPending, isAuthed, isAdmin]);

  const stats = useQuery({ ...orpc.admin.stats.queryOptions(), enabled: isAdmin });
  const pins = useQuery({ ...orpc.admin.pins.queryOptions({ input: { limit: 40 } }), enabled: isAdmin && tab === "pins" });
  const users = useQuery({ ...orpc.admin.users.queryOptions({ input: { limit: 50 } }), enabled: isAdmin && tab === "users" });

  const deletePin = useMutation({
    mutationFn: (id: number) => client.admin.deletePin({ id }),
    onSuccess: () => {
      toast("Pin removed");
      qc.invalidateQueries({ queryKey: orpc.admin.pins.queryOptions({ input: { limit: 40 } }).queryKey });
      qc.invalidateQueries({ queryKey: orpc.admin.stats.queryOptions().queryKey });
    },
    onError: () => toast("Could not delete pin", "error"),
  });

  const setRole = useMutation({
    mutationFn: (v: { userId: string; role: "user" | "admin" }) => client.admin.setRole(v),
    onSuccess: () => {
      toast("Role updated");
      qc.invalidateQueries({ queryKey: orpc.admin.users.queryOptions({ input: { limit: 50 } }).queryKey });
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Could not update role", "error"),
  });

  if (isPending || !user)
    return <Layout><div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div></Layout>;

  if (!isAdmin)
    return <Layout><div className="py-32 text-center text-muted-foreground">You don't have access to this page.</div></Layout>;

  return (
    <Layout>
      <div className="mb-1 flex items-center gap-2">
        <ShieldCheck className="size-6 text-primary" />
        <h1 className="font-display text-3xl font-semibold">Admin</h1>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">Moderate content and manage the FeastFind community.</p>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={Users} label="Members" value={stats.data?.users ?? 0} />
        <StatCard icon={ImageIcon} label="Pins" value={stats.data?.pins ?? 0} />
        <StatCard icon={MessageCircle} label="Comments" value={stats.data?.comments ?? 0} />
        <StatCard icon={Layers} label="Boards" value={stats.data?.boards ?? 0} />
      </div>

      <div className="mb-5 flex gap-2 border-b">
        {(["pins", "users"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
              tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "pins" ? "Content moderation" : "Members"}
          </button>
        ))}
      </div>

      {tab === "pins" && (
        <div className="space-y-2">
          {pins.isLoading && <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>}
          {pins.data?.map((p) => (
            <div key={p.id} className="flex items-center gap-4 rounded-2xl border p-3">
              <img src={p.mediaUrl} alt={p.title} className="size-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{p.title}</div>
                <div className="text-sm text-muted-foreground">
                  by {p.authorName} · {p.category} · {compact(p.likeCount)} likes · {compact(p.commentCount)} comments · {timeAgo(p.createdAt)}
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => { if (confirm(`Delete "${p.title}"? This cannot be undone.`)) deletePin.mutate(p.id); }}
                disabled={deletePin.isPending}
                className="rounded-full text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            </div>
          ))}
          {pins.data?.length === 0 && <div className="py-16 text-center text-muted-foreground">No pins.</div>}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-2">
          {users.isLoading && <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>}
          {users.data?.map((u) => {
            const isSelf = u.id === user.id;
            const admin = u.role === "admin";
            return (
              <div key={u.id} className="flex items-center gap-4 rounded-2xl border p-3">
                <Avatar name={u.name} seed={u.id} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{u.name}</span>
                    {admin && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">admin</span>}
                    {u.isCreator && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">creator</span>}
                  </div>
                  <div className="truncate text-sm text-muted-foreground">{u.email} · joined {timeAgo(u.createdAt)}</div>
                </div>
                <Button
                  variant="outline"
                  disabled={isSelf || setRole.isPending}
                  onClick={() => setRole.mutate({ userId: u.id, role: admin ? "user" : "admin" })}
                  className="rounded-full"
                  title={isSelf ? "You can't change your own role" : undefined}
                >
                  {admin ? <><Shield className="size-4" /> Revoke admin</> : <><ShieldCheck className="size-4" /> Make admin</>}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
