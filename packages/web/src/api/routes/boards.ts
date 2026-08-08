import { z } from "zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import * as s from "../database/schema";
import { authed, withUser } from "../middleware/auth";

export const boards = {
  /** Boards owned by a user (public ones for others, all for self). */
  byOwner: withUser.input(z.object({ ownerId: z.string() })).handler(async ({ input, context }) => {
    const isSelf = context.user?.id === input.ownerId;
    const conds = [eq(s.boards.ownerId, input.ownerId)];
    if (!isSelf) conds.push(eq(s.boards.isPrivate, false));
    const rows = await db.select().from(s.boards).where(and(...conds)).orderBy(desc(s.boards.id));
    return rows;
  }),

  /** Current user's boards (for the save-to-board picker). */
  mine: authed.handler(async ({ context }) => {
    return db.select().from(s.boards).where(eq(s.boards.ownerId, context.user.id)).orderBy(desc(s.boards.id));
  }),

  get: withUser.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [board] = await db.select().from(s.boards).where(eq(s.boards.id, input.id));
    if (!board) throw new ORPCError("NOT_FOUND");
    if (board.isPrivate && board.ownerId !== context.user?.id) throw new ORPCError("FORBIDDEN");
    const [owner] = await db.select({ id: s.user.id, name: s.user.name, username: s.user.username, image: s.user.image }).from(s.user).where(eq(s.user.id, board.ownerId));
    const bp = await db.select({ pinId: s.boardPins.pinId }).from(s.boardPins).where(eq(s.boardPins.boardId, input.id)).orderBy(desc(s.boardPins.id));
    const pinIds = bp.map((r) => r.pinId);
    const pins = pinIds.length ? await db.select().from(s.pins).where(inArray(s.pins.id, pinIds)) : [];
    // preserve save order
    const order = new Map(pinIds.map((id, i) => [id, i]));
    pins.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return { board, owner, pins };
  }),

  create: authed.input(z.object({ title: z.string().min(1), description: z.string().optional(), isPrivate: z.boolean().default(false) })).handler(async ({ input, context }) => {
    const [board] = await db.insert(s.boards).values({ ...input, ownerId: context.user.id }).returning();
    return board;
  }),

  remove: authed.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [board] = await db.select().from(s.boards).where(eq(s.boards.id, input.id));
    if (!board) throw new ORPCError("NOT_FOUND");
    if (board.ownerId !== context.user.id) throw new ORPCError("FORBIDDEN");
    await db.delete(s.boards).where(eq(s.boards.id, input.id));
    return { ok: true };
  }),

  /** Save a pin to a board (creates a default board if none given). */
  savePin: authed.input(z.object({ pinId: z.number(), boardId: z.number().optional(), newBoardTitle: z.string().optional() })).handler(async ({ input, context }) => {
    const [pin] = await db.select().from(s.pins).where(eq(s.pins.id, input.pinId));
    if (!pin) throw new ORPCError("NOT_FOUND");

    let boardId = input.boardId;
    if (!boardId) {
      if (input.newBoardTitle) {
        const [b] = await db.insert(s.boards).values({ title: input.newBoardTitle, ownerId: context.user.id }).returning();
        boardId = b.id;
      } else {
        const [existing] = await db.select().from(s.boards).where(and(eq(s.boards.ownerId, context.user.id), eq(s.boards.title, "My Saves")));
        if (existing) boardId = existing.id;
        else {
          const [b] = await db.insert(s.boards).values({ title: "My Saves", ownerId: context.user.id }).returning();
          boardId = b.id;
        }
      }
    }

    const [dupe] = await db.select().from(s.boardPins).where(and(eq(s.boardPins.boardId, boardId), eq(s.boardPins.pinId, input.pinId)));
    if (dupe) return { boardId, alreadySaved: true };

    await db.insert(s.boardPins).values({ boardId, pinId: input.pinId, userId: context.user.id });
    await db.update(s.boards).set({ pinCount: sql`${s.boards.pinCount} + 1`, coverUrl: pin.mediaUrl }).where(eq(s.boards.id, boardId));
    await db.update(s.pins).set({ saveCount: sql`${s.pins.saveCount} + 1` }).where(eq(s.pins.id, input.pinId));
    return { boardId, alreadySaved: false };
  }),

  /** Remove a saved pin (from a specific board, or all of the user's boards). */
  unsavePin: authed.input(z.object({ pinId: z.number(), boardId: z.number().optional() })).handler(async ({ input, context }) => {
    const conds = [eq(s.boardPins.userId, context.user.id), eq(s.boardPins.pinId, input.pinId)];
    if (input.boardId) conds.push(eq(s.boardPins.boardId, input.boardId));
    const rows = await db.select().from(s.boardPins).where(and(...conds));
    if (rows.length === 0) return { ok: true };
    await db.delete(s.boardPins).where(and(...conds));
    for (const r of rows) {
      await db.update(s.boards).set({ pinCount: sql`max(${s.boards.pinCount} - 1, 0)` }).where(eq(s.boards.id, r.boardId));
    }
    await db.update(s.pins).set({ saveCount: sql`max(${s.pins.saveCount} - ${rows.length}, 0)` }).where(eq(s.pins.id, input.pinId));
    return { ok: true };
  }),
};
