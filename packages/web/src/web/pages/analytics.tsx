import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { Eye, Heart, Bookmark, MessageCircle, Users, Loader2 } from "lucide-react";
import { orpc } from "../lib/api";
import { useSession, authModal } from "../lib/session";
import { compact } from "../lib/format";
import { Layout } from "../components/layout";

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="rounded-2xl border p-4">
      <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div className="font-display text-2xl font-semibold">{compact(value)}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

export default function Analytics() {
  const { user, isAuthed, isPending } = useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isPending && !isAuthed) { authModal.open(); navigate("/"); }
  }, [isPending, isAuthed]);

  const { data, isLoading } = useQuery({
    ...orpc.users.analytics.queryOptions({ input: { userId: user?.id ?? "" } }),
    enabled: !!user,
  });

  if (isLoading || !data)
    return <Layout><div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div></Layout>;

  return (
    <Layout wide>
      <h1 className="mb-1 font-display text-3xl font-semibold">Creator analytics</h1>
      <p className="mb-6 text-muted-foreground">Your reach across {data.pinCount} pins over the last 14 days.</p>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat icon={Eye} label="Views" value={data.totals.views} />
        <Stat icon={Heart} label="Likes" value={data.totals.likes} />
        <Stat icon={Bookmark} label="Saves" value={data.totals.saves} />
        <Stat icon={MessageCircle} label="Comments" value={data.totals.comments} />
        <Stat icon={Users} label="Followers" value={data.counts.followers} />
      </div>

      <div className="mb-6 rounded-2xl border p-5">
        <h2 className="mb-4 font-semibold">Engagement over time</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.timeseries} margin={{ left: -18, right: 8, top: 4 }}>
              <defs>
                <linearGradient id="gViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gLikes" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-5)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="var(--chart-5)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "var(--foreground)" }}
              />
              <Area type="monotone" dataKey="views" stroke="var(--chart-1)" strokeWidth={2} fill="url(#gViews)" />
              <Area type="monotone" dataKey="likes" stroke="var(--chart-5)" strokeWidth={2} fill="url(#gLikes)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border p-5">
        <h2 className="mb-4 font-semibold">Top performing pins</h2>
        <div className="space-y-2">
          {data.topPins.map((p, i) => (
            <Link key={p.id} href={`/pin/${p.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-accent">
              <span className="w-5 text-center font-display text-lg font-semibold text-muted-foreground">{i + 1}</span>
              <img src={p.mediaUrl} className="size-12 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{p.title}</div>
                <div className="text-xs text-muted-foreground">{p.category}</div>
              </div>
              <div className="flex shrink-0 gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Heart className="size-3.5" /> {compact(p.likeCount)}</span>
                <span className="flex items-center gap-1"><Bookmark className="size-3.5" /> {compact(p.saveCount)}</span>
              </div>
            </Link>
          ))}
          {data.topPins.length === 0 && <p className="text-sm text-muted-foreground">Publish some pins to see analytics.</p>}
        </div>
      </div>
    </Layout>
  );
}
