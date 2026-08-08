import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { user } from "./auth-schema";

export * from "./auth-schema";

const now = () => integer("created_at", { mode: "timestamp_ms" })
  .notNull()
  .$defaultFn(() => new Date());

/** Content unit — a food/dish/hotel/deal pin. */
export const pins = sqliteTable(
  "pins",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description"),
    mediaUrl: text("media_url").notNull(),
    mediaType: text("media_type").notNull().default("image"), // image | video
    width: integer("width").notNull().default(1000),
    height: integer("height").notNull().default(1000),
    category: text("category").notNull(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    location: text("location"),
    sourceName: text("source_name"),
    sourceUrl: text("source_url"),
    price: real("price"),
    discountPercent: integer("discount_percent"),
    rating: real("rating"),
    authorId: text("author_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    viewCount: integer("view_count").notNull().default(0),
    likeCount: integer("like_count").notNull().default(0),
    saveCount: integer("save_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    createdAt: now(),
  },
  (t) => [
    index("pins_category_idx").on(t.category),
    index("pins_author_idx").on(t.authorId),
    index("pins_created_idx").on(t.createdAt),
  ],
);

/** Boards / collections. */
export const boards = sqliteTable(
  "boards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description"),
    coverUrl: text("cover_url"),
    isPrivate: integer("is_private", { mode: "boolean" }).notNull().default(false),
    ownerId: text("owner_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    pinCount: integer("pin_count").notNull().default(0),
    createdAt: now(),
  },
  (t) => [index("boards_owner_idx").on(t.ownerId)],
);

export const boardPins = sqliteTable(
  "board_pins",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    boardId: integer("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
    pinId: integer("pin_id").notNull().references(() => pins.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [
    uniqueIndex("board_pins_unique").on(t.boardId, t.pinId),
    index("board_pins_pin_idx").on(t.pinId),
    index("board_pins_user_idx").on(t.userId),
  ],
);

export const likes = sqliteTable(
  "likes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pinId: integer("pin_id").notNull().references(() => pins.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [
    uniqueIndex("likes_unique").on(t.pinId, t.userId),
    index("likes_user_idx").on(t.userId),
  ],
);

export const follows = sqliteTable(
  "follows",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    followerId: text("follower_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    followingId: text("following_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [
    uniqueIndex("follows_unique").on(t.followerId, t.followingId),
    index("follows_following_idx").on(t.followingId),
  ],
);

export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pinId: integer("pin_id").notNull().references(() => pins.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: now(),
  },
  (t) => [index("comments_pin_idx").on(t.pinId)],
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pinId: integer("pin_id").notNull().references(() => pins.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    body: text("body"),
    createdAt: now(),
  },
  (t) => [
    uniqueIndex("reviews_unique").on(t.pinId, t.userId),
    index("reviews_pin_idx").on(t.pinId),
  ],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // like | follow | comment
    actorId: text("actor_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    pinId: integer("pin_id").references(() => pins.id, { onDelete: "cascade" }),
    read: integer("read", { mode: "boolean" }).notNull().default(false),
    createdAt: now(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

/** User interest weights per category — powers recommendations. */
export const interests = sqliteTable(
  "interests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    weight: real("weight").notNull().default(1),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("interests_unique").on(t.userId, t.category)],
);
