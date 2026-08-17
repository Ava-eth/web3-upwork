import { tierColor, tierLabel, type BadgeTier } from "@/lib/reputation";
import { cn } from "@/lib/utils";
import { Star, Shield, Award, BadgeCheck } from "lucide-react";

export function ReputationBadge({
  tier,
  score,
  showScore = false,
  size = "md",
}: {
  tier: BadgeTier;
  score?: number;
  showScore?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const icon =
    tier === "top_rated_plus" ? (
      <BadgeCheck className="w-3.5 h-3.5" />
    ) : tier === "top_rated" ? (
      <Award className="w-3.5 h-3.5" />
    ) : tier === "rising_talent" ? (
      <Star className="w-3.5 h-3.5" />
    ) : (
      <Shield className="w-3.5 h-3.5" />
    );

  const sizeClasses = {
    sm: "text-[10px] px-1.5 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        tierColor(tier),
        sizeClasses[size],
      )}
    >
      {icon}
      {tierLabel(tier)}
      {showScore && score !== undefined && (
        <span className="opacity-70">· {score}</span>
      )}
    </span>
  );
}
