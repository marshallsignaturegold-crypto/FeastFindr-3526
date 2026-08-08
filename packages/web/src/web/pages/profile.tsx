import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Loader2, BarChart3, Lock } from "lucide-react";
import { client, orpc } from "../lib/api";
import { useSession, useAuthGate } from "../lib/session";
import { compact } from "../lib/format";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";

export default function Profile() {
  const [, params] = useRoute("/u/:handle");
  const handle = params?.handle ?? "";
  const { user } = useSession();
  const gate = useAuthGate();
  const [tab, setTab] = useState<"pins" | "boards">("pins");
  const [following, setFollowing] = useState(false);

  const { data: profile, isLoading } = useQuery(orpc.users.profile.queryOptions({ input: { handle } }));
  useEffect(() => setFollowing(profile?.isFollowing ?? false), [profile]);

  const { data: pins } = useQuery({
    ...orpc.pins.byAuthor.queryOptions({ input: { authorId: profile?.id ?? "" } }),
    enabled: !!profile,
  });
  const { data: boards } = useQuery({
    ...orpc.boards.byOwner.queryOptions({ input: { ownerId: profile?.id ?? "" } }),
    enabled: !!profile,
  });

  if (isLoading)
    return <Layout><div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div></Layout>;
  if (!profile)
    return <Layout><div className="py-32 text-center text-muted-foreground">User not found.</div></Layout>;

  function follow() {
    gate(async () => {
      const next = !following;
      setFollowing(next);
      try { await client.social.toggleFollow({ targetId: profile!.id }); }
      catch { setFollowing(!next); }
    });
  }

  return (
    <Layout wide>
      {/* cover */}
      <div className="relative mb-16 h-44 overflow-hidden rounded-3xl bg-gradient-to-br from-primary/25 via-accent to-secondary sm:h-56">
        {profile.coverUrl && <img src={profile.coverUrl} className="size-full object-cover" />}
        <div className="absolute -bottom-12 left-6 sm:left-8">
          <div className="rounded-full border-4 border-background">
            <Avatar name={profile.name} image={profile.image} seed={profile.id} size={96} />
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-semibold">{profile.name}</h1>
            {profile.isCreator && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Creator</span>}
          </div>
          <p className="text-muted-foreground">@{profile.username ?? "user"}</p>
          {profile.bio && <p className="mt-2 max-w-lg text-sm">{profile.bio}</p>}
          <div className="mt-3 flex gap-5 text-sm">
            <span><strong>{compact(profile.counts.pins)}</strong> <span className="text-muted-foreground">pins</span></span>
            <span><strong>{compact(profile.counts.followers)}</strong> <span className="text-muted-foreground">followers</span></span>
            <span><strong>{compact(profile.counts.following)}</strong> <span className="text-muted-foreground">following</span></span>
          </div>
        </div>
        <div className="flex gap-2">
          {profile.isSelf ? (
            <>
              <Link href="/settings"><Button variant="outline" className="rounded-full">Edit profile</Button></Link>
              <Link href="/analytics"><Button variant="outline" className="rounded-full"><BarChart3 className="size-4" /> Analytics</Button></Link>
            </>
          ) : (
            <Button onClick={follow} variant={following ? "secondary" : "default"} className="rounded-full">
              {following ? "Following" : "Follow"}
            </Button>
          )}
        </div>
      </div>

      <div className="mb-5 flex gap-1 border-b">
        {(["pins", "boards"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
              tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t} {t === "pins" ? `(${profile.counts.pins})` : boards ? `(${boards.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "pins" ? (
        <Masonry pins={pins ?? []} loading={!pins} empty={<p className="text-muted-foreground">No pins yet.</p>} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {boards?.map((b) => (
            <Link key={b.id} href={`/board/${b.id}`} className="group">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                {b.coverUrl ? (
                  <img src={b.coverUrl} className="size-full object-cover transition-transform group-hover:scale-105" />
                ) : (
                  <div className="flex size-full items-center justify-center text-3xl">📌</div>
                )}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="truncate font-medium">{b.title}</span>
                {b.isPrivate && <Lock className="size-3 shrink-0 text-muted-foreground" />}
              </div>
              <div className="text-xs text-muted-foreground">{b.pinCount} pins</div>
            </Link>
          ))}
          {boards?.length === 0 && <p className="col-span-full py-8 text-center text-muted-foreground">No boards yet.</p>}
        </div>
      )}
    </Layout>
  );
}
