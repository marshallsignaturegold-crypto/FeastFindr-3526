import type { AppRouterClient } from "../../api";

type FeedResult = Awaited<ReturnType<AppRouterClient["pins"]["feed"]>>;
export type Pin = FeedResult["items"][number];

export type PinDetail = Awaited<ReturnType<AppRouterClient["pins"]["byId"]>>;
export type Board = Awaited<ReturnType<AppRouterClient["boards"]["mine"]>>[number];
export type Profile = Awaited<ReturnType<AppRouterClient["users"]["profile"]>>;
export type Analytics = Awaited<ReturnType<AppRouterClient["users"]["analytics"]>>;
export type NotificationItem = Awaited<ReturnType<AppRouterClient["notifications"]["list"]>>[number];
