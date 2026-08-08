import { Link, useRoute, useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Lock, Trash2, ArrowLeft } from "lucide-react";
import { client, orpc } from "../lib/api";
import { useSession } from "../lib/session";
import { Layout } from "../components/layout";
import { Masonry } from "../components/masonry";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { toast } from "../components/ui/toast";

export default function BoardPage() {
  const [, params] = useRoute("/board/:id");
  const id = Number(params?.id);
  const [, navigate] = useLocation();
  const { user } = useSession();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery(orpc.boards.get.queryOptions({ input: { id } }));

  if (isLoading)
    return <Layout><div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div></Layout>;
  if (!data)
    return <Layout><div className="py-32 text-center text-muted-foreground">Board not found.</div></Layout>;

  const isOwner = user?.id === data.owner?.id;

  async function removeBoard() {
    if (!confirm("Delete this board? This cannot be undone.")) return;
    try {
      await client.boards.remove({ id });
      toast("Board deleted");
      navigate(`/u/${user!.username ?? user!.id}`);
    } catch { toast("Could not delete", "error"); }
  }

  return (
    <Layout wide>
      <button onClick={() => history.back()} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back
      </button>

      <div className="mb-8 flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-4xl font-semibold">{data.board.title}</h1>
          {data.board.isPrivate && <Lock className="size-5 text-muted-foreground" />}
        </div>
        {data.board.description && <p className="mt-1 max-w-lg text-muted-foreground">{data.board.description}</p>}
        <div className="mt-3 flex items-center gap-3">
          {data.owner && (
            <Link href={`/u/${data.owner.username ?? data.owner.id}`} className="flex items-center gap-2 hover:opacity-80">
              <Avatar name={data.owner.name} image={data.owner.image} seed={data.owner.id} size={28} />
              <span className="text-sm">{data.owner.name}</span>
            </Link>
          )}
          <span className="text-sm text-muted-foreground">· {data.board.pinCount} pins</span>
        </div>
        {isOwner && (
          <Button onClick={removeBoard} variant="outline" size="sm" className="mt-4 rounded-full text-destructive hover:bg-destructive/10">
            <Trash2 className="size-4" /> Delete board
          </Button>
        )}
      </div>

      <Masonry pins={data.pins as any} empty={<p className="text-muted-foreground">No pins saved to this board yet.</p>} />
    </Layout>
  );
}
