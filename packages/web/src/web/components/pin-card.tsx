import { useState } from "react";
import { Link } from "wouter";
import { motion } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { Heart, Bookmark, MapPin } from "lucide-react";
import { client } from "../lib/api";
import { useAuthGate } from "../lib/session";
import { compact, money } from "../lib/format";
import type { Pin } from "../lib/types";
import { Avatar } from "./ui/avatar";
import { saveModal } from "./save-modal";
import { cn } from "@/lib/utils";

export function PinCard({ pin }: { pin: Pin }) {
  const qc = useQueryClient();
  const gate = useAuthGate();
  const [liked, setLiked] = useState(pin.liked);
  const [saved, setSaved] = useState(pin.saved);
  const [likeCount, setLikeCount] = useState(pin.likeCount);
  const [hover, setHover] = useState(false);

  const discounted = pin.discountPercent != null && pin.price != null;
  const finalPrice = discounted ? pin.price! * (1 - pin.discountPercent! / 100) : pin.price ?? null;

  function toggleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    gate(async () => {
      const next = !liked;
      setLiked(next);
      setLikeCount((c) => c + (next ? 1 : -1));
      try {
        await client.social.toggleLike({ pinId: pin.id });
      } catch {
        setLiked(!next);
        setLikeCount((c) => c + (next ? -1 : 1));
      }
    });
  }

  function onSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    gate(() => {
      setSaved(true);
      saveModal.open({ id: pin.id, title: pin.title });
    });
  }

  return (
    <motion.div
      className="group relative mb-4 block break-inside-avoid"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <Link href={`/pin/${pin.id}`} className="block overflow-hidden rounded-2xl">
        <div className="relative overflow-hidden rounded-2xl bg-muted">
          <img
            src={pin.mediaUrl}
            alt={pin.title}
            width={pin.width}
            height={pin.height}
            loading="lazy"
            style={{ aspectRatio: `${pin.width} / ${pin.height}` }}
            className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* discount badge */}
          {discounted && (
            <div className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-lg">
              -{pin.discountPercent}%
            </div>
          )}

          {/* hover overlay */}
          <div
            className={cn(
              "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/25 opacity-0 transition-opacity duration-300",
              hover && "opacity-100",
            )}
          />

          {/* save button */}
          <button
            onClick={onSave}
            className={cn(
              "absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold shadow-lg transition-all",
              hover || saved ? "opacity-100" : "opacity-0",
              saved ? "bg-foreground text-background" : "bg-primary text-primary-foreground hover:brightness-105",
            )}
          >
            <Bookmark className={cn("size-4", saved && "fill-current")} />
            {saved ? "Saved" : "Save"}
          </button>

          {/* bottom meta on hover */}
          <div className={cn("absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 transition-all duration-300", hover ? "opacity-100" : "opacity-0")}>
            <div className="min-w-0">
              {pin.location && (
                <div className="flex items-center gap-1 text-xs font-medium text-white/90">
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate">{pin.location}</span>
                </div>
              )}
            </div>
            <button
              onClick={toggleLike}
              className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-foreground shadow backdrop-blur hover:bg-white"
            >
              <Heart className={cn("size-3.5", liked ? "fill-[var(--like)] text-[var(--like)]" : "text-foreground")} />
              {compact(likeCount)}
            </button>
          </div>
        </div>
      </Link>

      {/* footer */}
      <div className="px-1 pt-2">
        <Link href={`/pin/${pin.id}`}>
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary">{pin.title}</h3>
        </Link>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          {pin.author && (
            <Link href={`/u/${pin.author.username ?? pin.author.id}`} className="flex min-w-0 items-center gap-1.5 hover:opacity-80">
              <Avatar name={pin.author.name} image={pin.author.image} seed={pin.author.id} size={20} />
              <span className="truncate text-xs text-muted-foreground">{pin.author.name}</span>
            </Link>
          )}
          {finalPrice != null && (
            <div className="flex shrink-0 items-baseline gap-1">
              {discounted && <span className="text-[11px] text-muted-foreground line-through">{money(pin.price)}</span>}
              <span className="text-sm font-bold text-primary">{money(Math.round(finalPrice))}</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
