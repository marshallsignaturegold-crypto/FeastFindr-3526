import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X, Plus, Lock, Check, Loader2 } from "lucide-react";
import { client, orpc } from "../lib/api";
import { Button } from "./ui/button";
import { toast } from "./ui/toast";

// external store: which pin is being saved
let currentPin: { id: number; title: string } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const saveModal = {
  open: (pin: { id: number; title: string }) => {
    currentPin = pin;
    emit();
  },
  close: () => {
    currentPin = null;
    emit();
  },
  current: () => currentPin,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function SaveModal() {
  const pin = useSyncExternalStore(saveModal.subscribe, saveModal.current, saveModal.current);
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [busy, setBusy] = useState<number | "new" | null>(null);

  const { data: boards, isLoading } = useQuery({
    ...orpc.boards.mine.queryOptions(),
    enabled: !!pin,
  });

  async function save(boardId?: number, newBoardTitle?: string) {
    if (!pin) return;
    setBusy(boardId ?? "new");
    try {
      await client.boards.savePin({ pinId: pin.id, boardId, newBoardTitle });
      toast(newBoardTitle ? `Saved to "${newBoardTitle}"` : "Saved to board");
      qc.invalidateQueries();
      saveModal.close();
      setCreating(false);
      setNewTitle("");
    } catch {
      toast("Could not save", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AnimatePresence>
      {pin && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={saveModal.close} />
          <motion.div
            className="relative flex max-h-[70vh] w-full max-w-sm flex-col rounded-3xl border bg-card p-6 shadow-2xl"
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <button onClick={saveModal.close} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="size-5" />
            </button>
            <h2 className="mb-1 font-display text-xl font-semibold">Save to board</h2>
            <p className="mb-4 truncate text-sm text-muted-foreground">{pin.title}</p>

            <div className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
              {isLoading && <Loader2 className="mx-auto my-6 size-5 animate-spin text-muted-foreground" />}
              {boards?.map((b) => (
                <button
                  key={b.id}
                  onClick={() => save(b.id)}
                  disabled={busy !== null}
                  className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-accent"
                >
                  <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                    {b.coverUrl ? <img src={b.coverUrl} className="size-full object-cover" /> : <span className="text-lg">📌</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-medium">
                      <span className="truncate">{b.title}</span>
                      {b.isPrivate && <Lock className="size-3 shrink-0 text-muted-foreground" />}
                    </div>
                    <div className="text-xs text-muted-foreground">{b.pinCount} pins</div>
                  </div>
                  {busy === b.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4 opacity-0 transition-opacity group-hover:opacity-40" />}
                </button>
              ))}
              {boards?.length === 0 && !creating && (
                <p className="py-4 text-center text-sm text-muted-foreground">No boards yet — create one below.</p>
              )}
            </div>

            <div className="mt-3 border-t pt-3">
              {creating ? (
                <div className="flex gap-2">
                  <input
                    autoFocus
                    className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
                    placeholder="Board name"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && newTitle.trim() && save(undefined, newTitle.trim())}
                  />
                  <Button onClick={() => newTitle.trim() && save(undefined, newTitle.trim())} disabled={!newTitle.trim() || busy === "new"}>
                    {busy === "new" ? <Loader2 className="size-4 animate-spin" /> : "Create"}
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => setCreating(true)}>
                  <Plus className="size-4" /> Create new board
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
