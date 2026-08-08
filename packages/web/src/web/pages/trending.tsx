import { useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { orpc } from "../lib/api";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";

export default function Trending() {
  const { data, isLoading } = useQuery(orpc.pins.trending.queryOptions({ input: { limit: 60 } }));
  return (
    <Layout wide>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <TrendingUp className="size-6" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-semibold">Trending now</h1>
          <p className="text-muted-foreground">The most saved, liked and talked-about finds this week.</p>
        </div>
      </div>
      <Masonry pins={data ?? []} loading={isLoading} />
    </Layout>
  );
}
