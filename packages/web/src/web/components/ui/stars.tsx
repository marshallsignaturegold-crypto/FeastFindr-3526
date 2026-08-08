import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({
  value,
  size = 14,
  onChange,
  className,
}: {
  value: number;
  size?: number;
  onChange?: (v: number) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= Math.round(value);
        const Cmp = onChange ? "button" : "span";
        return (
          <Cmp
            key={i}
            type={onChange ? "button" : undefined}
            onClick={onChange ? () => onChange(i) : undefined}
            className={onChange ? "transition-transform hover:scale-110" : undefined}
          >
            <Star
              style={{ width: size, height: size }}
              className={cn(filled ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")}
            />
          </Cmp>
        );
      })}
    </div>
  );
}
