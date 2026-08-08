import type { Pin } from "../lib/types";
import { PinCard } from "./pin-card";
import { FeedSkeleton } from "./ui/skeleton";

export function Masonry({
  pins,
  loading,
  empty,
}: {
  pins: Pin[];
  loading?: boolean;
  empty?: React.ReactNode;
}) {
  if (loading) return <FeedSkeleton />;
  if (pins.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        {empty ?? <p className="text-muted-foreground">Nothing here yet.</p>}
      </div>
    );
  return (
    <div className="masonry">
      {pins.map((pin) => (
        <PinCard key={pin.id} pin={pin} />
      ))}
    </div>
  );
}
