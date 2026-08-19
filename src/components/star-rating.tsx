import { cn } from "@/lib/utils";
import { useState } from "react";
import { Star } from "lucide-react";

type StarRatingProps = {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
};

const ICON_SIZES = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
} as const;

export function StarRating({
  rating,
  maxRating = 5,
  size = "md",
  showLabel = false,
  interactive = false,
  onChange,
  className,
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState(0);
  const displayRating = hoverRating || rating;

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: maxRating }, (_, i) => i + 1).map((star) => {
          const isFilled = star <= Math.round(displayRating);

          return (
            <button
              key={star}
              type="button"
              disabled={!interactive}
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              onClick={() => interactive && onChange?.(star)}
              onMouseEnter={() => interactive && setHoverRating(star)}
              onMouseLeave={() => interactive && setHoverRating(0)}
              className={cn("leading-none", interactive && "cursor-pointer")}
            >
              <Star
                className={cn(
                  ICON_SIZES[size],
                  "transition-colors",
                  isFilled ? "fill-foreground text-foreground" : "text-muted-foreground/40"
                )}
              />
            </button>
          );
        })}
      </div>
      {showLabel && (
        <span className="ml-1 text-sm font-medium text-muted-foreground tabular-nums">
          {displayRating.toFixed(1)} / {maxRating}
        </span>
      )}
    </div>
  );
}

type RatingBreakdownProps = {
  ratings: { stars: number; count: number }[];
  totalReviews: number;
  className?: string;
};

export function RatingBreakdown({ ratings, totalReviews, className }: RatingBreakdownProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {ratings.map(({ stars, count }) => {
        const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
        return (
          <div key={stars} className="flex items-center gap-3">
            <div className="flex w-12 items-center gap-1 text-sm font-medium tabular-nums">
              <span>{stars}</span>
              <Star className="h-3 w-3 fill-foreground text-foreground" />
            </div>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="w-12 text-right text-sm text-muted-foreground tabular-nums">{count}</div>
          </div>
        );
      })}
    </div>
  );
}
