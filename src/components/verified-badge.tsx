import { useQuery } from "@tanstack/react-query";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerifiedBadgeProps {
  address?: string;
  role?: string;
  isOrg?: boolean;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
  className?: string;
}

export function VerifiedBadge({
  address,
  role,
  isOrg,
  size = "md",
  showProgress = false,
  className,
}: VerifiedBadgeProps) {
  const { data: stakingStatus, isLoading } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
    staleTime: 30_000,
  });

  if (!address || isLoading || !stakingStatus) {
    return null;
  }

  const isClientOrOrg = isOrg || role === "client";
  const sizeClasses = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3.5 py-1.5 gap-2 font-black",
  };

  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-3.5 w-3.5",
    lg: "h-4 w-4",
  };

  // ONLY show Verified badge if all 3 requirements are met
  if (stakingStatus.isFullyVerified) {
    if (isClientOrOrg) {
      return (
        <span
          className={cn(
            "inline-flex items-center rounded-full font-bold bg-amber-500/10 border border-amber-500/30 text-amber-500 shadow-sm",
            sizeClasses[size],
            className
          )}
          title="Verified Organisation: Verified .work identity, active WORK stake, and verified KYC attestation on WorkChain L2"
        >
          <ShieldCheck className={iconSizes[size]} />
          <span>Verified Organisation</span>
        </span>
      );
    }

    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 shadow-sm",
          sizeClasses[size],
          className
        )}
        title="Verified Freelancer: Sovereign .work domain, active WORK stake, and verified KYC attestation on WorkChain L2"
      >
        <BadgeCheck className={iconSizes[size]} />
        <span>Verified Freelancer</span>
      </span>
    );
  }

  // If not fully verified and progress requested (e.g. on profile / dashboard)
  if (showProgress && stakingStatus.humanityLevel > 0) {
    const missing = stakingStatus.missingSteps.join(" • ");
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-semibold bg-muted/60 border border-border text-muted-foreground cursor-help",
          sizeClasses[size],
          className
        )}
        title={`Humanity Level ${stakingStatus.humanityLevel}/3. Missing: ${missing}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
        <span>Humanity {stakingStatus.humanityLevel}/3</span>
      </span>
    );
  }

  return null;
}
