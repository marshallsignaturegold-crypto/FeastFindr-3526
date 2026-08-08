import { z } from "zod";
import { and, desc, eq, inArray, like, lt, or, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import * as s from "../database/schema";
import { withUser, authed } from "../middleware/auth";

type PinRow = typeof s.pins.$inferSelect;

async function enrich(rows: PinRow[], userId: string | null) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const authorIds = [...new Set(rows.map((r) => r.authorId))];
  const authors = await db
    .select({ id: s.user.id, name: s.user.name, username: s.user.username, image: s.user.image, isCreator: s.user.isCreator })
    .from(s.user)
    .where(inArray(s.user.id, authorIds));
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  let likedSet = new Set<number>();
  let savedSet = new Set<number>();
  if (userId) {
    const liked = await db.select({ pinId: s.likes.pinId }).from(s.likes).where(and(eq(s.likes.userId, userId), inArray(s.likes.pinId, ids)));
    likedSet = new Set(liked.map((l) => l.pinId));
    const saved = await db.select({ pinId: s.boardPins.pinId }).from(s.boardPins).where(and(eq(s.boardPins.userId, userId), inArray(s.boardPins.pinId, ids)));
    savedSet = new Set(saved.map((b) => b.pinId));
  }

  return rows.map((r) => ({
    ...r,
    author: authorMap.get(r.authorId) ?? null,
    liked: likedSet.has(r.id),
    saved: savedSet.has(r.id),
  }));
}

const feedInput = z.object({
  category: z.string().optional(),
  cursor: z.number().optional(), // pin id to paginate before
  limit: z.number().min(1).max(50).default(24),
});

export const pins = {
  /** Masonry feed with cursor pagination (newest first). */
  feed: withUser.input(feedInput).handler(async ({ input, context }) => {
    const conds = [];
    if (input.category && input.category !== "Featured Discounts") {
      conds.push(eq(s.pins.category, input.category));
    }
    if (input.category === "Featured Discounts") {
      conds.push(sql`${s.pins.discountPercent} is not null`);
    }
    if (input.cursor) conds.push(lt(s.pins.id, input.cursor));

    const rows = await db
      .select()
      .from(s.pins)
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(s.pins.id))
      .limit(input.limit + 1);

    const hasMore = rows.length > input.limit;
    const page = rows.slice(0, input.limit);
    const items = await enrich(page, context.user?.id ?? null);
    return { items, nextCursor: hasMore ? page[page.length - 1].id : null };
  }),

  /** Trending — ranked by weighted engagement, recent window. */
  trending: withUser.input(z.object({ limit: z.number().max(60).default(30) })).handler(async ({ input, context }) => {
    const rows = await db
      .select()
      .from(s.pins)
      .orderBy(desc(sql`(${s.pins.likeCount} * 3 + ${s.pins.saveCount} * 4 + ${s.pins.commentCount} * 2 + ${s.pins.viewCount})`))
      .limit(input.limit);
    return enrich(rows, context.user?.id ?? null);
  }),

  byId: withUser.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.id));
    if (!pin) throw new ORPCError("NOT_FOUND", { message: "Pin not found" });
    const [enriched] = await enrich([pin], context.user?.id ?? null);
    return enriched;
  }),

  /** Related pins: same category, excluding current. */
  related: withUser.input(z.object({ id: z.number(), category: z.string(), limit: z.number().default(12) })).handler(async ({ input, context }) => {
    const rows = await db
      .select()
      .from(s.pins)
      .where(and(eq(s.pins.category, input.category), sql`${s.pins.id} != ${input.id}`))
      .orderBy(desc(sql`(${s.pins.likeCount} + ${s.pins.saveCount})`))
      .limit(input.limit);
    return enrich(rows, context.user?.id ?? null);
  }),

  search: withUser.input(z.object({ q: z.string(), limit: z.number().max(50).default(30) })).handler(async ({ input, context }) => {
    const term = `%${input.q.toLowerCase()}%`;
    const rows = await db
      .select()
      .from(s.pins)
      .where(
        or(
          like(sql`lower(${s.pins.title})`, term),
          like(sql`lower(${s.pins.description})`, term),
          like(sql`lower(${s.pins.category})`, term),
          like(sql`lower(${s.pins.location})`, term),
          like(sql`lower(${s.pins.tags})`, term),
        ),
      )
      .orderBy(desc(sql`(${s.pins.likeCount} + ${s.pins.saveCount})`))
      .limit(input.limit);
    return enrich(rows, context.user?.id ?? null);
  }),

  byAuthor: withUser.input(z.object({ authorId: z.string(), limit: z.number().default(40) })).handler(async ({ input, context }) => {
    const rows = await db.select().from(s.pins).where(eq(s.pins.authorId, input.authorId)).orderBy(desc(s.pins.id)).limit(input.limit);
    return enrich(rows, context.user?.id ?? null);
  }),

  incrementView: withUser.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    await db.update(s.pins).set({ viewCount: sql`${s.pins.viewCount} + 1` }).where(eq(s.pins.id, input.id));
    return { ok: true };
  }),

  create: authed
    .input(z.object({
      title: z.string().min(1),
      description: z.string().optional(),
      mediaUrl: z.string().min(1),
      mediaType: z.enum(["image", "video"]).default("image"),
      width: z.number().default(1000),
      height: z.number().default(1000),
      category: z.string(),
      tags: z.array(z.string()).default([]),
      location: z.string().optional(),
      price: z.number().optional(),
      discountPercent: z.number().optional(),
    }))
    .handler(async ({ input, context }) => {
      const [pin] = await db.insert(s.pins).values({ ...input, authorId: context.user.id }).returning();
      // mark the author as a creator once they post
      await db.update(s.user).set({ isCreator: true }).where(eq(s.user.id, context.user.id));
      return pin;
    }),

  remove: authed.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.id));
    if (!pin) throw new ORPCError("NOT_FOUND");
    const isAdmin = (context.user as { role?: string }).role === "admin";
    if (pin.authorId !== context.user.id && !isAdmin) throw new ORPCError("FORBIDDEN");
    await db.delete(s.pins).where(eq(s.pins.id, input.id));
    return { ok: true };
  }),
};
