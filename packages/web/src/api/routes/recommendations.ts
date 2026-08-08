import { z } from "zod";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { generateText } from "ai";
import { db } from "../database";
import * as s from "../database/schema";
import { withUser } from "../middleware/auth";
import { gateway, MODEL } from "../lib/gateway";

const CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Dessert", "Drinks", "Best Hotels"];

async function enrich(rows: (typeof s.pins.$inferSelect)[], userId: string | null) {
  if (rows.length === 0) return [];
  const authorIds = [...new Set(rows.map((r) => r.authorId))];
  const authors = await db
    .select({ id: s.user.id, name: s.user.name, username: s.user.username, image: s.user.image, isCreator: s.user.isCreator })
    .from(s.user)
    .where(inArray(s.user.id, authorIds));
  const amap = new Map(authors.map((a) => [a.id, a]));
  let liked = new Set<number>();
  let saved = new Set<number>();
  if (userId) {
    const ids = rows.map((r) => r.id);
    const l = await db.select({ pinId: s.likes.pinId }).from(s.likes).where(sql`${s.likes.userId} = ${userId} and ${inArray(s.likes.pinId, ids)}`);
    liked = new Set(l.map((x) => x.pinId));
    const b = await db.select({ pinId: s.boardPins.pinId }).from(s.boardPins).where(sql`${s.boardPins.userId} = ${userId} and ${inArray(s.boardPins.pinId, ids)}`);
    saved = new Set(b.map((x) => x.pinId));
  }
  return rows.map((r) => ({ ...r, author: amap.get(r.authorId) ?? null, liked: liked.has(r.id), saved: saved.has(r.id) }));
}

export const recommendations = {
  /** AI-powered search suggestions from a partial query. Falls back to static list. */
  suggestions: withUser.input(z.object({ q: z.string() })).handler(async ({ input }) => {
    const q = input.q.trim();
    const fallback = [
      "Truffle pizza near me", "Cozy brunch spots", "Rooftop cocktails",
      "Best steak dinner", "Matcha latte cafes", "Boutique hotels with a view",
      "Fresh sushi platters", "Decadent chocolate desserts",
    ];
    if (q.length < 2) return { suggestions: fallback.slice(0, 6) };
    try {
      const { text } = await generateText({
        model: gateway(MODEL),
        prompt: `You are the search assistant for FeastFind, a food & hospitality discovery app (dishes, restaurants, drinks, hotels, deals). A user typed: "${q}". Return exactly 6 short, appetizing autocomplete search suggestions that complete or relate to their query. One per line, no numbering, no quotes, max 5 words each.`,
      });
      const list = text.split("\n").map((l) => l.replace(/^[-*\d.\s]+/, "").trim()).filter(Boolean).slice(0, 6);
      return { suggestions: list.length ? list : fallback.slice(0, 6) };
    } catch {
      return { suggestions: fallback.filter((f) => f.toLowerCase().includes(q.toLowerCase())).concat(fallback).slice(0, 6) };
    }
  }),

  /** Personalized feed based on the user's interest weights; popular fallback for guests. */
  forYou: withUser.input(z.object({ limit: z.number().max(50).default(30) })).handler(async ({ input, context }) => {
    if (!context.user) {
      const rows = await db.select().from(s.pins).orderBy(desc(sql`(${s.pins.likeCount} + ${s.pins.saveCount})`)).limit(input.limit);
      return { items: await enrich(rows, null), basedOn: [] as string[] };
    }
    const ints = await db.select().from(s.interests).where(eq(s.interests.userId, context.user.id)).orderBy(desc(s.interests.weight));
    const topCats = ints.slice(0, 3).map((i) => i.category);
    if (topCats.length === 0) {
      const rows = await db.select().from(s.pins).orderBy(desc(sql`(${s.pins.likeCount} + ${s.pins.saveCount})`)).limit(input.limit);
      return { items: await enrich(rows, context.user.id), basedOn: [] };
    }
    const rows = await db
      .select()
      .from(s.pins)
      .where(inArray(s.pins.category, topCats.length ? topCats : CATEGORIES))
      .orderBy(desc(sql`(${s.pins.likeCount} + ${s.pins.saveCount} + ${s.pins.viewCount} * 0.1)`))
      .limit(input.limit);
    return { items: await enrich(rows, context.user.id), basedOn: topCats };
  }),
};
