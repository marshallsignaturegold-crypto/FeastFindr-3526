import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { Loader2 } from "lucide-react";
import { orpc } from "../lib/api";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";
import type { Pin } from "../lib/types";

export default function Home() {
  const search = useSearch();
  const category = new URLSearchParams(search).get("category") ?? undefined;

  const query = useInfiniteQuery(
    orpc.pins.feed.infiniteOptions({
      input: (cursor: number | undefined) => ({ category, cursor, limit: 24 }),
      initialPageParam: undefined as number | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
  );

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && query.hasNextPage && !query.isFetchingNextPage) {
          query.fetchNextPage();
        }
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);

  const pins: Pin[] = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Layout showCategories wide>
      {!category && (
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Discover what's worth a seat at the table
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            Hand-picked dishes, restaurants, drinks and stays from creators who know.
          </p>
        </div>
      )}
      {category && (
        <h1 className="mb-5 font-display text-2xl font-semibold">{category}</h1>
      )}

      <Masonry pins={pins} loading={query.isLoading} />

      <div ref={sentinel} className="flex h-16 items-center justify-center">
        {query.isFetchingNextPage && <Loader2 className="size-6 animate-spin text-muted-foreground" />}
        {!query.hasNextPage && pins.length > 0 && (
          <span className="text-sm text-muted-foreground">You've reached the end 🍽️</span>
        )}
      </div>
    </Layout>
  );
}
