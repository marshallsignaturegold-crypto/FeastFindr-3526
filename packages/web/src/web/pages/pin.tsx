import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Heart, Bookmark, Share2, MapPin, Send, Star, Trash2, ArrowLeft, Loader2,
} from "lucide-react";
import { client, orpc } from "../lib/api";
import { useSession, useAuthGate, authModal } from "../lib/session";
import { compact, money, timeAgo } from "../lib/format";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Stars } from "../components/ui/stars";
import { toast } from "../components/ui/toast";
import { saveModal } from "../components/save-modal";
import { cn } from "@/lib/utils";

export default function PinPage() {
  const [, params] = useRoute("/pin/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();
  const { user, isAuthed } = useSession();
  const gate = useAuthGate();

  const { data: pin, isLoading } = useQuery(orpc.pins.byId.queryOptions({ input: { id } }));

  useEffect(() => {
    if (id) client.pins.incrementView({ id }).catch(() => {});
  }, [id]);

  if (isLoading)
    return (
      <Layout>
        <div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div>
      </Layout>
    );
  if (!pin)
    return (
      <Layout>
        <div className="py-32 text-center text-muted-foreground">Pin not found.</div>
      </Layout>
    );

  return (
    <Layout wide>
      <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to feed
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <img
            src={pin.mediaUrl}
            alt={pin.title}
            className="w-full rounded-3xl object-cover shadow-sm"
          />
        </div>

        <div>
          <PinHeader pin={pin} gate={gate} />
          <ReviewsSection pinId={id} isAuthed={isAuthed} />
          <CommentsSection pinId={id} isAuthed={isAuthed} userId={user?.id} role={user?.role} qc={qc} />
        </div>
      </div>

      <RelatedSection id={id} category={pin.category} />
    </Layout>
  );
}

function PinHeader({ pin, gate }: { pin: NonNullable<Awaited<ReturnType<typeof client.pins.byId>>>; gate: (fn: () => void) => void }) {
  const [liked, setLiked] = useState(pin.liked);
  const [likeCount, setLikeCount] = useState(pin.likeCount);
  const [saved, setSaved] = useState(pin.saved);
  const [following, setFollowing] = useState(false);
  const discounted = pin.discountPercent != null && pin.price != null;
  const finalPrice = discounted ? pin.price! * (1 - pin.discountPercent! / 100) : pin.price ?? null;

  const { data: followState } = useQuery({
    ...orpc.social.isFollowing.queryOptions({ input: { targetId: pin.author?.id ?? "" } }),
    enabled: !!pin.author,
  });
  useEffect(() => setFollowing(followState?.following ?? false), [followState]);

  function like() {
    gate(async () => {
      const next = !liked;
      setLiked(next);
      setLikeCount((c) => c + (next ? 1 : -1));
      try { await client.social.toggleLike({ pinId: pin.id }); }
      catch { setLiked(!next); setLikeCount((c) => c + (next ? -1 : 1)); }
    });
  }
  function save() {
    gate(() => { setSaved(true); saveModal.open({ id: pin.id, title: pin.title }); });
  }
  function follow() {
    if (!pin.author) return;
    gate(async () => {
      const next = !following;
      setFollowing(next);
      try { await client.social.toggleFollow({ targetId: pin.author!.id }); }
      catch { setFollowing(!next); }
    });
  }
  function share() {
    navigator.clipboard?.writeText(window.location.href);
    toast("Link copied to clipboard");
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Link href={`/?category=${encodeURIComponent(pin.category)}`} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium hover:bg-accent">
          {pin.category}
        </Link>
        {pin.rating != null && (
          <span className="flex items-center gap-1 text-sm font-medium">
            <Star className="size-3.5 fill-amber-400 text-amber-400" /> {pin.rating}
          </span>
        )}
      </div>

      <h1 className="font-display text-3xl font-semibold leading-tight">{pin.title}</h1>
      {pin.description && <p className="mt-2 text-muted-foreground">{pin.description}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {pin.location && <span className="flex items-center gap-1"><MapPin className="size-4" /> {pin.location}</span>}
        <span>{compact(pin.viewCount)} views</span>
        <span>{compact(pin.saveCount)} saves</span>
      </div>

      {finalPrice != null && (
        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-primary">{money(Math.round(finalPrice))}</span>
          {discounted && (
            <>
              <span className="text-muted-foreground line-through">{money(pin.price)}</span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">Save {pin.discountPercent}%</span>
            </>
          )}
        </div>
      )}

      {Array.isArray(pin.tags) && pin.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {pin.tags.map((t) => (
            <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground hover:bg-accent">
              #{t}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button onClick={like} variant={liked ? "default" : "outline"} className="rounded-full">
          <Heart className={cn("size-4", liked && "fill-current")} /> {compact(likeCount)}
        </Button>
        <Button onClick={save} variant={saved ? "default" : "outline"} className="rounded-full">
          <Bookmark className={cn("size-4", saved && "fill-current")} /> {saved ? "Saved" : "Save"}
        </Button>
        <Button onClick={share} variant="outline" size="icon" className="rounded-full">
          <Share2 className="size-4" />
        </Button>
      </div>

      {pin.author && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border p-3">
          <Link href={`/u/${pin.author.username ?? pin.author.id}`} className="flex min-w-0 items-center gap-3 hover:opacity-90">
            <Avatar name={pin.author.name} image={pin.author.image} seed={pin.author.id} size={44} />
            <div className="min-w-0">
              <div className="truncate font-semibold">{pin.author.name}</div>
              <div className="truncate text-xs text-muted-foreground">@{pin.author.username ?? "creator"}</div>
            </div>
          </Link>
          <Button onClick={follow} variant={following ? "secondary" : "default"} className="rounded-full">
            {following ? "Following" : "Follow"}
          </Button>
        </div>
      )}
    </div>
  );
}

function ReviewsSection({ pinId, isAuthed }: { pinId: number; isAuthed: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery(orpc.social.listReviews.queryOptions({ input: { pinId } }));
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!rating) { toast("Pick a rating first", "info"); return; }
    setBusy(true);
    try {
      await client.social.addReview({ pinId, rating, body: body || undefined });
      setRating(0); setBody("");
      toast("Review posted");
      qc.invalidateQueries({ queryKey: orpc.social.listReviews.queryOptions({ input: { pinId } }).queryKey });
      qc.invalidateQueries({ queryKey: orpc.pins.byId.queryOptions({ input: { id: pinId } }).queryKey });
    } catch { toast("Could not post review", "error"); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-8 border-t pt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Reviews</h2>
        {data && data.count > 0 && (
          <div className="flex items-center gap-1.5 text-sm">
            <Stars value={data.average} /> <span className="font-semibold">{data.average}</span>
            <span className="text-muted-foreground">({data.count})</span>
          </div>
        )}
      </div>

      {isAuthed && (
        <div className="mb-4 rounded-2xl border p-3">
          <Stars value={rating} size={22} onChange={setRating} className="mb-2" />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share your experience (optional)…"
            className="w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            rows={2}
          />
          <div className="mt-2 flex justify-end">
            <Button onClick={submit} disabled={busy} size="sm" className="rounded-full">
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Post review"}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {data?.reviews.map((r) => (
          <div key={r.id} className="flex gap-3">
            <Avatar name={r.userName} image={r.userImage} seed={r.userId} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{r.userName}</span>
                <Stars value={r.rating} size={12} />
                <span className="text-xs text-muted-foreground">{timeAgo(r.createdAt)}</span>
              </div>
              {r.body && <p className="mt-0.5 text-sm text-muted-foreground">{r.body}</p>}
            </div>
          </div>
        ))}
        {data?.reviews.length === 0 && <p className="text-sm text-muted-foreground">No reviews yet. Be the first.</p>}
      </div>
    </div>
  );
}

function CommentsSection({
  pinId, isAuthed, userId, role, qc,
}: {
  pinId: number; isAuthed: boolean; userId?: string; role?: string | null; qc: ReturnType<typeof useQueryClient>;
}) {
  const key = orpc.social.listComments.queryOptions({ input: { pinId } }).queryKey;
  const { data } = useQuery(orpc.social.listComments.queryOptions({ input: { pinId } }));
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await client.social.addComment({ pinId, body: body.trim() });
      setBody("");
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: orpc.pins.byId.queryOptions({ input: { id: pinId } }).queryKey });
    } catch { toast("Could not comment", "error"); }
    finally { setBusy(false); }
  }
  async function remove(cid: number) {
    try {
      await client.social.deleteComment({ id: cid });
      qc.invalidateQueries({ queryKey: key });
    } catch { toast("Could not delete", "error"); }
  }

  return (
    <div className="mt-8 border-t pt-6">
      <h2 className="mb-3 font-display text-xl font-semibold">Comments {data ? `(${data.length})` : ""}</h2>

      {isAuthed ? (
        <div className="mb-4 flex gap-2">
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Add a comment…"
            className="flex-1 rounded-full border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
          />
          <Button onClick={submit} disabled={busy} size="icon" className="rounded-full">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </Button>
        </div>
      ) : (
        <button onClick={() => authModal.open()} className="mb-4 w-full rounded-full border bg-secondary/40 px-4 py-2.5 text-left text-sm text-muted-foreground hover:bg-accent">
          Sign in to join the conversation…
        </button>
      )}

      <div className="space-y-3">
        {data?.map((c) => (
          <div key={c.id} className="group flex gap-3">
            <Avatar name={c.userName} image={c.userImage} seed={c.userId} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{c.userName}</span>
                <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
                {(c.userId === userId || role === "admin") && (
                  <button onClick={() => remove(c.id)} className="ml-auto text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">{c.body}</p>
            </div>
          </div>
        ))}
        {data?.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
      </div>
    </div>
  );
}

function RelatedSection({ id, category }: { id: number; category: string }) {
  const { data } = useQuery(orpc.pins.related.queryOptions({ input: { id, category, limit: 18 } }));
  if (!data || data.length === 0) return null;
  return (
    <div className="mt-12">
      <h2 className="mb-4 font-display text-2xl font-semibold">More like this</h2>
      <Masonry pins={data} />
    </div>
  );
}
