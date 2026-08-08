import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { SearchX } from "lucide-react";
import { orpc } from "../lib/api";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";

export default function Search() {
  const search = useSearch();
  const q = new URLSearchParams(search).get("q") ?? "";

  const { data, isLoading } = useQuery({
    ...orpc.pins.search.queryOptions({ input: { q, limit: 50 } }),
    enabled: q.length > 0,
  });

  return (
    <Layout showCategories wide>
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Results for</p>
        <h1 className="font-display text-3xl font-semibold">"{q}"</h1>
        {data && <p className="mt-1 text-sm text-muted-foreground">{data.length} {data.length === 1 ? "result" : "results"}</p>}
      </div>
      <Masonry
        pins={data ?? []}
        loading={isLoading}
        empty={
          <div className="flex flex-col items-center gap-3">
            <SearchX className="size-10 text-muted-foreground/50" />
            <p className="text-muted-foreground">No matches for "{q}". Try another search.</p>
          </div>
        }
      />
    </Layout>
  );
}
