import { cn } from "@/lib/utils";
import { useState } from "react";

type StarRatingProps = {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
};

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

  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
  };

  const displayRating = hoverRating || rating;

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className={cn("flex items-center", sizeClasses[size])}>
        {Array.from({ length: maxRating }, (_, i) => i + 1).map((star) => {
          const isFilled = star <= displayRating;
          const isPartial = star === Math.ceil(displayRating) && displayRating % 1 !== 0;

          return (
            <button
              key={star}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange?.(star)}
              onMouseEnter={() => interactive && setHoverRating(star)}
              onMouseLeave={() => interactive && setHoverRating(0)}
              className={cn(
                "relative",
                interactive && "cursor-pointer hover:scale-110 transition-transform"
              )}
            >
              <span
                className={cn(
                  "transition-colors",
                  isFilled ? "text-yellow-400" : "text-gray-300"
                )}
              >
                {isPartial ? "★" : isFilled ? "★" : "☆"}
              </span>
            </button>
          );
        })}
      </div>
      {showLabel && (
        <span className="text-sm font-medium text-muted-foreground ml-1">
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
            <div className="flex items-center gap-1 text-sm font-medium w-12">
              <span>{stars}</span>
              <span className="text-yellow-400">★</span>
            </div>
            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-400 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="text-sm text-muted-foreground w-12 text-right">{count}</div>
          </div>
        );
      })}
    </div>
  );
}
