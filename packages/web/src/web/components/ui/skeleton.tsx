import { cn } from "@/lib/utils";

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div style={style} className={cn("animate-pulse rounded-lg bg-muted/70", className)} />;
}

/** Masonry-shaped loading placeholders for the feed. */
export function FeedSkeleton({ count = 18 }: { count?: number }) {
  const heights = [220, 300, 260, 340, 200, 280, 320, 240];
  return (
    <div className="masonry">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="w-full rounded-2xl" style={{ height: heights[i % heights.length] }} />
      ))}
    </div>
  );
}
