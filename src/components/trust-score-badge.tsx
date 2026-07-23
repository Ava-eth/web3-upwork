import { cn } from "@/lib/utils";

type TrustScoreBadgeProps = {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
};

export function TrustScoreBadge({ 
  score, 
  size = "md", 
  showLabel = true,
  className 
}: TrustScoreBadgeProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-50 border-green-200";
    if (score >= 60) return "text-blue-600 bg-blue-50 border-blue-200";
    if (score >= 40) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "Poor";
  };

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-bold",
        getScoreColor(score),
        sizeClasses[size],
        className
      )}
    >
      <span>{score.toFixed(0)}</span>
      {showLabel && (
        <>
          <span className="text-current/60">•</span>
          <span className="font-medium">{getScoreLabel(score)}</span>
        </>
      )}
    </div>
  );
}

type ReputationLevelBadgeProps = {
  level: "newcomer" | "rising" | "established" | "expert" | "elite";
  className?: string;
};

export function ReputationLevelBadge({ level, className }: ReputationLevelBadgeProps) {
  const levelConfig = {
    newcomer: {
      label: "Newcomer",
      color: "text-gray-600 bg-gray-100 border-gray-200",
      icon: "🌱",
    },
    rising: {
      label: "Rising Star",
      color: "text-blue-600 bg-blue-50 border-blue-200",
      icon: "⭐",
    },
    established: {
      label: "Established",
      color: "text-purple-600 bg-purple-50 border-purple-200",
      icon: "💼",
    },
    expert: {
      label: "Expert",
      color: "text-orange-600 bg-orange-50 border-orange-200",
      icon: "🏆",
    },
    elite: {
      label: "Elite",
      color: "text-yellow-600 bg-yellow-50 border-yellow-200",
      icon: "👑",
    },
  };

  const config = levelConfig[level];

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold",
        config.color,
        className
      )}
    >
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </div>
  );
}

type VerificationBadgeProps = {
  type: "github" | "ens" | "email" | "phone" | "kyc" | "identity" | "developer" | "company";
  verified: boolean;
  size?: "sm" | "md";
  className?: string;
};

export function VerificationBadge({ type, verified, size = "md", className }: VerificationBadgeProps) {
  const badgeConfig = {
    github: { label: "GitHub", icon: "💻" },
    ens: { label: "ENS", icon: "🌐" },
    email: { label: "Email", icon: "✉️" },
    phone: { label: "Phone", icon: "📱" },
    kyc: { label: "KYC", icon: "🆔" },
    identity: { label: "Identity", icon: "✓" },
    developer: { label: "Developer", icon: "👨‍💻" },
    company: { label: "Company", icon: "🏢" },
  };

  const config = badgeConfig[type];
  const sizeClasses = size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-2.5 py-1";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border font-medium",
        verified
          ? "text-green-700 bg-green-50 border-green-200"
          : "text-gray-500 bg-gray-50 border-gray-200 opacity-60",
        sizeClasses,
        className
      )}
      title={verified ? `${config.label} Verified` : `${config.label} Not Verified`}
    >
      <span>{config.icon}</span>
      <span>{config.label}</span>
      {verified && <span className="text-green-600">✓</span>}
    </div>
  );
}
