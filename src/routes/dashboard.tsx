import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import {
  LayoutDashboard, User, Briefcase, FileText, Star, BadgeCheck,
  Building2, Crown, ChevronDown, Check, Trophy, Gavel, Coins, EyeOff, Wallet, MessageSquare, AtSign,
} from "lucide-react";

import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { getAccountTypes, getProfile, shortAddress, type AccountType } from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — WORK CHAIN" },
      { name: "description", content: "Your WORK CHAIN home — profile, jobs, proposals, reputation, workspace and premium." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardLayout,
});

const CONTEXT_KEY = "workchain.dashboard.context";

export type DashboardContext = AccountType;

function DashboardLayout() {
  const { address, isConnected } = useAccount();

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

  const [ctx, setCtx] = useState<DashboardContext>("freelancer");

  // Hydrate context from account types + localStorage
  useEffect(() => {
    if (types.length === 0) return;
    const stored = typeof window !== "undefined" ? (localStorage.getItem(CONTEXT_KEY) as DashboardContext | null) : null;
    if (stored && types.includes(stored)) {
      setCtx(stored);
    } else if (types[0]) {
      setCtx(types[0]);
    }
  }, [types.length]); // Only depend on length, not the array itself

  const changeCtx = (c: DashboardContext) => {
    setCtx(c);
    if (typeof window !== "undefined") localStorage.setItem(CONTEXT_KEY, c);
  };

  if (!isConnected || !address) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16 text-center">
          <h1 className="font-display font-black text-3xl tracking-tight">Connect your wallet</h1>
          <p className="mt-2 text-muted-foreground">Sign in to open your dashboard.</p>
          <div className="mt-6 flex justify-center"><UserConnectButton /></div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 lg:py-10">
        <div className="grid lg:grid-cols-[240px_1fr] gap-6 lg:gap-10">
          <DashboardSidebar
            address={address}
            types={types}
            ctx={ctx}
            onCtxChange={changeCtx}
            isPremium={!!profile?.is_premium}
            isLoadingTypes={isLoading}
          />
          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}

function DashboardSidebar({
  address, types, ctx, onCtxChange, isPremium, isLoadingTypes,
}: {
  address: string;
  types: AccountType[];
  ctx: DashboardContext;
  onCtxChange: (c: DashboardContext) => void;
  isPremium: boolean;
  isLoadingTypes: boolean;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  const items: { to: string; label: string; icon: React.ReactNode; show: boolean }[] = [
    { to: "/dashboard", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" />, show: true },
    { to: "/dashboard/profile", label: "Profile", icon: <User className="h-4 w-4" />, show: true },
    { to: "/dashboard/proposals", label: "My proposals", icon: <FileText className="h-4 w-4" />, show: ctx === "freelancer" },
    { to: "/dashboard/jobs", label: "Posted jobs", icon: <Briefcase className="h-4 w-4" />, show: ctx === "client" || ctx === "anonymous" },
    { to: "/dashboard/workspace", label: "Workspace", icon: <Building2 className="h-4 w-4" />, show: ctx === "client" },
    { to: "/dashboard/inbox", label: "Inbox", icon: <MessageSquare className="h-4 w-4" />, show: true },
    { to: "/dashboard/appeals", label: "Appeals", icon: <Gavel className="h-4 w-4" />, show: true },

    { to: "/dashboard/reputation", label: "Reputation & reviews", icon: <Trophy className="h-4 w-4" />, show: true },
    { to: "/dashboard/chainhub", label: "ChainHub activity", icon: <Star className="h-4 w-4" />, show: true },
    { to: "/dashboard/wallet", label: "In-app wallet", icon: <Wallet className="h-4 w-4" />, show: true },
    { to: "/dashboard/names", label: "Work Name Service", icon: <AtSign className="h-4 w-4" />, show: true },
    { to: "/dashboard/staking", label: "WORK staking", icon: <Coins className="h-4 w-4" />, show: true },
  ];

  return (
    <aside className="lg:sticky lg:top-24 h-max">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Signed in as</div>
        <div className="mt-1 font-mono text-sm">{shortAddress(address)}</div>
        {isPremium && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-foreground text-background px-2 py-0.5 text-[10px] font-bold uppercase">
            <Crown className="h-3 w-3" /> Premium
          </div>
        )}

        <div className="mt-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Acting as</div>
          <ContextSwitcher
            ctx={ctx}
            types={types}
            onChange={onCtxChange}
            onManage={() => navigate({ to: "/dashboard/staking" })}
            loading={isLoadingTypes}
          />
        </div>
      </div>

      <nav className="mt-4 rounded-2xl border border-border bg-card p-2">
        {items.filter((i) => i.show).map((item) => {
          const active = item.to === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

function ContextSwitcher({
  ctx, types, onChange, onManage, loading,
}: {
  ctx: DashboardContext;
  types: AccountType[];
  onChange: (c: DashboardContext) => void;
  onManage: () => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const labels: Record<AccountType, { label: string; icon: React.ReactNode }> = {
    freelancer: { label: "Freelancer", icon: <User className="h-4 w-4" /> },
    client: { label: "Organisation", icon: <Building2 className="h-4 w-4" /> },
    anonymous: { label: "Anonymous", icon: <EyeOff className="h-4 w-4" /> },
  };
  const current = labels[ctx];

  if (loading) return <div className="h-9 rounded-md bg-muted animate-pulse" />;

  if (types.length === 0) {
    return (
      <div className="text-xs text-muted-foreground">
        Pick an account type to get started.
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-2 text-sm font-semibold hover:bg-muted transition"
      >
        <span className="flex items-center gap-2">{current.icon}{current.label}</span>
        <ChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-full rounded-md border border-border bg-popover shadow-lg overflow-hidden">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => { onChange(t); setOpen(false); }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted transition text-left"
            >
              <span className="flex items-center gap-2">{labels[t].icon}{labels[t].label}</span>
              {t === ctx && <Check className="h-4 w-4" />}
            </button>
          ))}
          <button
            onClick={() => { setOpen(false); onManage(); }}
            className="w-full px-3 py-2 text-xs font-semibold text-primary hover:bg-muted transition border-t border-border text-left"
          >
            + Add another account type
          </button>
        </div>
      )}
    </div>
  );
}
