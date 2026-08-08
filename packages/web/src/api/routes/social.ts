import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import * as s from "../database/schema";
import { authed, withUser } from "../middleware/auth";

async function bumpInterest(userId: string, category: string, delta: number) {
  const [existing] = await db.select().from(s.interests).where(and(eq(s.interests.userId, userId), eq(s.interests.category, category)));
  if (existing) {
    await db.update(s.interests).set({ weight: existing.weight + delta, updatedAt: new Date() }).where(eq(s.interests.id, existing.id));
  } else {
    await db.insert(s.interests).values({ userId, category, weight: 1 + delta });
  }
}

async function notify(userId: string, actorId: string, type: string, pinId?: number) {
  if (userId === actorId) return;
  await db.insert(s.notifications).values({ userId, actorId, type, pinId: pinId ?? null });
}

export const social = {
  toggleLike: authed.input(z.object({ pinId: z.number() })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.pinId));
    if (!pin) throw new ORPCError("NOT_FOUND");
    const [existing] = await db.select().from(s.likes).where(and(eq(s.likes.pinId, input.pinId), eq(s.likes.userId, context.user.id)));
    if (existing) {
      await db.delete(s.likes).where(eq(s.likes.id, existing.id));
      await db.update(s.pins).set({ likeCount: sql`max(${s.pins.likeCount} - 1, 0)` }).where(eq(s.pins.id, input.pinId));
      return { liked: false };
    }
    await db.insert(s.likes).values({ pinId: input.pinId, userId: context.user.id });
    await db.update(s.pins).set({ likeCount: sql`${s.pins.likeCount} + 1` }).where(eq(s.pins.id, input.pinId));
    await bumpInterest(context.user.id, pin.category, 1);
    await notify(pin.authorId, context.user.id, "like", pin.id);
    return { liked: true };
  }),

  toggleFollow: authed.input(z.object({ targetId: z.string() })).handler(async ({ input, context }) => {
    if (input.targetId === context.user.id) throw new ORPCError("BAD_REQUEST", { message: "Cannot follow yourself" });
    const [existing] = await db.select().from(s.follows).where(and(eq(s.follows.followerId, context.user.id), eq(s.follows.followingId, input.targetId)));
    if (existing) {
      await db.delete(s.follows).where(eq(s.follows.id, existing.id));
      return { following: false };
    }
    await db.insert(s.follows).values({ followerId: context.user.id, followingId: input.targetId });
    await notify(input.targetId, context.user.id, "follow");
    return { following: true };
  }),

  isFollowing: withUser.input(z.object({ targetId: z.string() })).handler(async ({ input, context }) => {
    if (!context.user) return { following: false };
    const [row] = await db.select().from(s.follows).where(and(eq(s.follows.followerId, context.user.id), eq(s.follows.followingId, input.targetId)));
    return { following: !!row };
  }),

  listComments: withUser.input(z.object({ pinId: z.number() })).handler(async ({ input }) => {
    const rows = await db
      .select({
        id: s.comments.id,
        body: s.comments.body,
        createdAt: s.comments.createdAt,
        userId: s.comments.userId,
        userName: s.user.name,
        userImage: s.user.image,
        username: s.user.username,
      })
      .from(s.comments)
      .innerJoin(s.user, eq(s.comments.userId, s.user.id))
      .where(eq(s.comments.pinId, input.pinId))
      .orderBy(desc(s.comments.id));
    return rows;
  }),

  addComment: authed.input(z.object({ pinId: z.number(), body: z.string().min(1).max(1000) })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.pinId));
    if (!pin) throw new ORPCError("NOT_FOUND");
    const [c] = await db.insert(s.comments).values({ pinId: input.pinId, userId: context.user.id, body: input.body }).returning();
    await db.update(s.pins).set({ commentCount: sql`${s.pins.commentCount} + 1` }).where(eq(s.pins.id, input.pinId));
    await notify(pin.authorId, context.user.id, "comment", pin.id);
    return c;
  }),

  deleteComment: authed.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [c] = await db.select().from(s.comments).where(eq(s.comments.id, input.id));
    if (!c) throw new ORPCError("NOT_FOUND");
    const isAdmin = (context.user as { role?: string }).role === "admin";
    if (c.userId !== context.user.id && !isAdmin) throw new ORPCError("FORBIDDEN");
    await db.delete(s.comments).where(eq(s.comments.id, input.id));
    await db.update(s.pins).set({ commentCount: sql`max(${s.pins.commentCount} - 1, 0)` }).where(eq(s.pins.id, c.pinId));
    return { ok: true };
  }),

  listReviews: withUser.input(z.object({ pinId: z.number() })).handler(async ({ input }) => {
    const rows = await db
      .select({
        id: s.reviews.id,
        rating: s.reviews.rating,
        body: s.reviews.body,
        createdAt: s.reviews.createdAt,
        userId: s.reviews.userId,
        userName: s.user.name,
        userImage: s.user.image,
      })
      .from(s.reviews)
      .innerJoin(s.user, eq(s.reviews.userId, s.user.id))
      .where(eq(s.reviews.pinId, input.pinId))
      .orderBy(desc(s.reviews.id));
    const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
    return { reviews: rows, average: Math.round(avg * 10) / 10, count: rows.length };
  }),

  addReview: authed.input(z.object({ pinId: z.number(), rating: z.number().min(1).max(5), body: z.string().max(1000).optional() })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.pinId));
    if (!pin) throw new ORPCError("NOT_FOUND");
    const [existing] = await db.select().from(s.reviews).where(and(eq(s.reviews.pinId, input.pinId), eq(s.reviews.userId, context.user.id)));
    if (existing) {
      await db.update(s.reviews).set({ rating: input.rating, body: input.body ?? null }).where(eq(s.reviews.id, existing.id));
    } else {
      await db.insert(s.reviews).values({ pinId: input.pinId, userId: context.user.id, rating: input.rating, body: input.body ?? null });
    }
    const all = await db.select({ rating: s.reviews.rating }).from(s.reviews).where(eq(s.reviews.pinId, input.pinId));
    const avg = all.reduce((a, r) => a + r.rating, 0) / all.length;
    await db.update(s.pins).set({ rating: Math.round(avg * 10) / 10 }).where(eq(s.pins.id, input.pinId));
    return { ok: true };
  }),
};
