import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../database";
import * as s from "../database/schema";
import { authed } from "../middleware/auth";

export const notifications = {
  list: authed.handler(async ({ context }) => {
    const rows = await db
      .select({
        id: s.notifications.id,
        type: s.notifications.type,
        read: s.notifications.read,
        createdAt: s.notifications.createdAt,
        pinId: s.notifications.pinId,
        actorId: s.notifications.actorId,
        actorName: s.user.name,
        actorImage: s.user.image,
        actorUsername: s.user.username,
      })
      .from(s.notifications)
      .innerJoin(s.user, eq(s.notifications.actorId, s.user.id))
      .where(eq(s.notifications.userId, context.user.id))
      .orderBy(desc(s.notifications.id))
      .limit(50);
    return rows;
  }),

  unreadCount: authed.handler(async ({ context }) => {
    const rows = await db.select({ id: s.notifications.id }).from(s.notifications).where(and(eq(s.notifications.userId, context.user.id), eq(s.notifications.read, false)));
    return { count: rows.length };
  }),

  markAllRead: authed.handler(async ({ context }) => {
    await db.update(s.notifications).set({ read: true }).where(eq(s.notifications.userId, context.user.id));
    return { ok: true };
  }),
};
