import { z } from "zod";
import { desc, eq, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import * as s from "../database/schema";
import { admined } from "../middleware/auth";

export const admin = {
  stats: admined.handler(async () => {
    const [u] = await db.select({ c: sql<number>`count(*)` }).from(s.user);
    const [p] = await db.select({ c: sql<number>`count(*)` }).from(s.pins);
    const [c] = await db.select({ c: sql<number>`count(*)` }).from(s.comments);
    const [b] = await db.select({ c: sql<number>`count(*)` }).from(s.boards);
    return { users: u?.c ?? 0, pins: p?.c ?? 0, comments: c?.c ?? 0, boards: b?.c ?? 0 };
  }),

  /** Content moderation queue — most recent pins with author + engagement. */
  pins: admined.input(z.object({ limit: z.number().default(40) })).handler(async ({ input }) => {
    return db
      .select({
        id: s.pins.id,
        title: s.pins.title,
        mediaUrl: s.pins.mediaUrl,
        category: s.pins.category,
        likeCount: s.pins.likeCount,
        commentCount: s.pins.commentCount,
        createdAt: s.pins.createdAt,
        authorId: s.pins.authorId,
        authorName: s.user.name,
      })
      .from(s.pins)
      .innerJoin(s.user, eq(s.pins.authorId, s.user.id))
      .orderBy(desc(s.pins.id))
      .limit(input.limit);
  }),

  deletePin: admined.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    await db.delete(s.pins).where(eq(s.pins.id, input.id));
    return { ok: true };
  }),

  users: admined.input(z.object({ limit: z.number().default(50) })).handler(async ({ input }) => {
    return db
      .select({ id: s.user.id, name: s.user.name, email: s.user.email, username: s.user.username, role: s.user.role, isCreator: s.user.isCreator, createdAt: s.user.createdAt })
      .from(s.user)
      .orderBy(desc(s.user.createdAt))
      .limit(input.limit);
  }),

  setRole: admined.input(z.object({ userId: z.string(), role: z.enum(["user", "admin"]) })).handler(async ({ input, context }) => {
    if (input.userId === context.user.id) throw new ORPCError("BAD_REQUEST", { message: "Cannot change your own role" });
    await db.update(s.user).set({ role: input.role }).where(eq(s.user.id, input.userId));
    return { ok: true };
  }),

  deleteComment: admined.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    const [c] = await db.select().from(s.comments).where(eq(s.comments.id, input.id));
    if (c) {
      await db.delete(s.comments).where(eq(s.comments.id, input.id));
      await db.update(s.pins).set({ commentCount: sql`max(${s.pins.commentCount} - 1, 0)` }).where(eq(s.pins.id, c.pinId));
    }
    return { ok: true };
  }),
};
