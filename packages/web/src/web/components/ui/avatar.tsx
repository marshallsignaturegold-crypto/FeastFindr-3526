import { cn } from "@/lib/utils";

const PALETTE = [
  "oklch(0.63 0.17 40)", // terracotta
  "oklch(0.6 0.14 145)", // green
  "oklch(0.58 0.15 260)", // blue
  "oklch(0.65 0.18 20)", // rose
  "oklch(0.68 0.15 75)", // amber
  "oklch(0.55 0.15 310)", // violet
  "oklch(0.6 0.13 190)", // teal
];

function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({
  name,
  image,
  seed,
  size = 40,
  className,
}: {
  name?: string | null;
  image?: string | null;
  seed?: string;
  size?: number;
  className?: string;
}) {
  const key = seed || name || "?";
  const bg = PALETTE[hash(key) % PALETTE.length];
  if (image) {
    return (
      <img
        src={image}
        alt={name ?? "avatar"}
        width={size}
        height={size}
        className={cn("rounded-full object-cover shrink-0", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={cn(
        "rounded-full shrink-0 flex items-center justify-center font-semibold text-white select-none",
        className,
      )}
      style={{ width: size, height: size, background: bg, fontSize: size * 0.4 }}
      aria-label={name ?? "avatar"}
    >
      {initials(name)}
    </div>
  );
}
