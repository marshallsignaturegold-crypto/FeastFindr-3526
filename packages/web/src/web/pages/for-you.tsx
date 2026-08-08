import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { orpc } from "../lib/api";
import { useSession, authModal } from "../lib/session";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";
import { Button } from "../components/ui/button";

export default function ForYou() {
  const { isAuthed } = useSession();
  const { data, isLoading } = useQuery(orpc.recommendations.forYou.queryOptions({ input: { limit: 50 } }));

  return (
    <Layout wide>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Sparkles className="size-6" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-semibold">For you</h1>
          <p className="text-muted-foreground">
            {data?.basedOn?.length
              ? `Personalized from your taste for ${data.basedOn.join(", ")}.`
              : "Popular picks — like and save a few to personalize this."}
          </p>
        </div>
      </div>

      {!isAuthed && (
        <div className="mb-6 flex flex-col items-start gap-2 rounded-2xl border bg-secondary/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">Sign in to get recommendations tuned to what you love.</p>
          <Button onClick={() => authModal.open()} className="rounded-full">Sign in</Button>
        </div>
      )}

      <Masonry pins={data?.items ?? []} loading={isLoading} />
    </Layout>
  );
}
