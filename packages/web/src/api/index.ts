import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { auth } from "./auth";
import { ping } from "./routes/ping";
import { pins } from "./routes/pins";
import { social } from "./routes/social";
import { boards } from "./routes/boards";
import { notifications } from "./routes/notifications";
import { users } from "./routes/users";
import { upload } from "./routes/upload";
import { recommendations } from "./routes/recommendations";
import { admin } from "./routes/admin";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
export const router = {
  ping,
  pins,
  social,
  boards,
  notifications,
  users,
  upload,
  recommendations,
  admin,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
// Better Auth handler (Hono v4 wildcard is a single `*`).
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

export default app;
