import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Briefcase, Building2, EyeOff, X, Check } from "lucide-react";
import {
  AccountType,
  addAccountType,
  getAccountTypes,
  getProfile,
} from "@/lib/marketplace";

import { PREMIUM_STAKE_WORK } from "@/lib/premium";

export function AccountTypeGate() {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);

  const { data: types = [], isLoading } = useQuery({
    queryKey: ["account-types", address],
    queryFn: () => getAccountTypes(address!),
    enabled: !!address,
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const isPremium = !!profile?.is_premium;
  const staked = Number((profile as { work_staked?: number } | null | undefined)?.work_staked ?? 0);

  const pick = useMutation({
    mutationFn: (type: AccountType) => addAccountType(address!, type),
    onSuccess: (_data, type) => {
      qc.invalidateQueries({ queryKey: ["account-types", address] });
      setDismissed(true);
      if (type === "client") navigate({ to: "/dashboard/workspace" });
      else if (type === "anonymous") navigate({ to: "/dashboard/staking" });
      else navigate({ to: "/dashboard/profile" });
    },
  });

  // Reset dismissal when wallet changes
  useEffect(() => {
    setDismissed(false);
  }, [address]);

  if (!isConnected || !address || isLoading || dismissed || types.length > 0) return null;

  const canPickAnonymous = isPremium || staked >= PREMIUM_STAKE_WORK;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-background border border-border rounded-2xl w-full max-w-3xl shadow-2xl">
        <div className="flex items-start justify-between p-6 border-b border-border">
          <div>
            <h2 className="font-display font-black text-2xl tracking-tight">Choose your account type</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pick how you want to use WORK CHAIN. You can only hold one account type unless you unlock premium by staking WORK.
            </p>
          </div>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Close"
            className="rounded-md p-1 hover:bg-muted transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 p-6">
          <OptionCard
            icon={<Briefcase className="h-6 w-6" />}
            title="Freelancer"
            description="Bid on jobs, get paid in USDC, build a reputation attached to your wallet."
            cta="Start freelancing"
            onClick={() => pick.mutate("freelancer")}
            disabled={pick.isPending}
          />
          <OptionCard
            icon={<Building2 className="h-6 w-6" />}
            title="Client"
            description="Post jobs, manage your organisation, clients, projects, team and builders."
            cta="Create client workspace"
            onClick={() => pick.mutate("client")}
            disabled={pick.isPending}
          />
          <OptionCard
            icon={<EyeOff className="h-6 w-6" />}
            title="Anonymous"
            description="Hire without any KYC. Requires premium — unlocked by staking WORK — and jobs must be escrow-funded before they open."
            cta={canPickAnonymous ? "Continue anonymously" : `Stake ${PREMIUM_STAKE_WORK.toLocaleString()} WORK`}
            onClick={() => pick.mutate("anonymous")}
            disabled={!canPickAnonymous || pick.isPending}
            badge="Premium"
          />
        </div>

        {pick.isError && (
          <div className="px-6 pb-4 text-sm text-destructive">
            {(pick.error as Error).message}
          </div>
        )}
      </div>
    </div>
  );
}

function OptionCard({
  icon,
  title,
  description,
  cta,
  onClick,
  disabled,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  cta: string;
  onClick: () => void;
  disabled?: boolean;
  badge?: string;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5 hover:border-primary/60 transition">
      <div className="flex items-center justify-between">
        <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">{icon}</div>
        {badge && (
          <span className="text-[10px] font-bold uppercase tracking-wide bg-foreground text-background rounded-full px-2 py-0.5">
            {badge}
          </span>
        )}
      </div>
      <h3 className="mt-4 font-bold text-lg">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground flex-1">{description}</p>
      <button
        onClick={onClick}
        disabled={disabled}
        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Check className="h-4 w-4" /> {cta}
      </button>
    </div>
  );
}
