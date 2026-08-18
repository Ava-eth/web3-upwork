import { cn } from "@/lib/utils";
import { Check, Minus } from "lucide-react";

type TrustScoreBadgeProps = {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
};

function scoreLabel(score: number) {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Low";
}

export function TrustScoreBadge({
  score,
  size = "md",
  showLabel = true,
  className,
}: TrustScoreBadgeProps) {
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 font-semibold text-foreground",
        sizeClasses[size],
        className
      )}
    >
      <span className="tabular-nums">{score.toFixed(0)}</span>
      {showLabel && (
        <>
          <span className="text-muted-foreground">/</span>
          <span className="font-medium text-muted-foreground">{scoreLabel(score)}</span>
        </>
      )}
    </div>
  );
}

type ReputationLevelBadgeProps = {
  level: "newcomer" | "rising" | "established" | "expert" | "elite";
  className?: string;
};

const LEVEL_LABELS: Record<ReputationLevelBadgeProps["level"], string> = {
  newcomer: "Newcomer",
  rising: "Rising",
  established: "Established",
  expert: "Expert",
  elite: "Elite",
};

export function ReputationLevelBadge({ level, className }: ReputationLevelBadgeProps) {
  const emphasised = level === "expert" || level === "elite";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold",
        emphasised
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-muted/40 text-foreground",
        className
      )}
    >
      {LEVEL_LABELS[level]}
    </div>
  );
}

type VerificationBadgeProps = {
  type: "github" | "ens" | "email" | "phone" | "kyc" | "identity" | "developer" | "company";
  verified: boolean;
  size?: "sm" | "md";
  className?: string;
};

const VERIFICATION_LABELS: Record<VerificationBadgeProps["type"], string> = {
  github: "GitHub",
  ens: "ENS",
  email: "Email",
  phone: "Phone",
  kyc: "KYC",
  identity: "Identity",
  developer: "Developer",
  company: "Company",
};

export function VerificationBadge({ type, verified, size = "md", className }: VerificationBadgeProps) {
  const label = VERIFICATION_LABELS[type];
  const sizeClasses = size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-2.5 py-1";
  const Icon = verified ? Check : Minus;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-medium",
        verified
          ? "border-foreground/20 bg-muted/60 text-foreground"
          : "border-border bg-transparent text-muted-foreground",
        sizeClasses,
        className
      )}
      title={verified ? `${label} verified` : `${label} not verified`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
    </div>
  );
}
