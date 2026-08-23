import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import {
  LayoutDashboard, User, Briefcase, FileText, Star, BadgeCheck,
  Building2, Crown, ChevronDown, Check, Trophy, Gavel, Coins, EyeOff, Wallet, MessageSquare, AtSign,
  Settings, LogOut, Bell,
} from "lucide-react";

import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { getAccountTypes, getProfile, shortAddress, type AccountType } from "@/lib/marketplace";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";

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

  // Get the preferred WNS label from localStorage
  const wnsLabel = getPreferredWnsLabel();
  const wnsName = wnsLabel ? fullName(wnsLabel) : null;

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
      {/* Dashboard Header with User Profile */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-16 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="font-display font-black text-xl tracking-tight">Dashboard</h1>
              {profile?.is_premium && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 text-xs font-bold">
                  <Crown className="h-3 w-3" />
                  PREMIUM
                </span>
              )}
            </div>
            <UserProfileWidget 
              address={address} 
              profile={profile} 
              wnsName={wnsName}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 lg:py-8">
        <div className="grid lg:grid-cols-[260px_1fr] gap-6 lg:gap-8">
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
    { to: "/dashboard/proposals", label: "My proposals", icon: <FileText className="h-4 w-4" />, show: ctx === "freelancer" },
    { to: "/dashboard/jobs", label: "Posted jobs", icon: <Briefcase className="h-4 w-4" />, show: ctx === "client" || ctx === "anonymous" },
    { to: "/dashboard/workspace", label: "Workspace", icon: <Building2 className="h-4 w-4" />, show: ctx === "client" },
    { to: "/dashboard/inbox", label: "Inbox", icon: <MessageSquare className="h-4 w-4" />, show: true },
    { to: "/dashboard/appeals", label: "Appeals", icon: <Gavel className="h-4 w-4" />, show: true },
    { to: "/dashboard/reputation", label: "Reputation", icon: <Trophy className="h-4 w-4" />, show: true },
    { to: "/dashboard/chainhub", label: "ChainHub", icon: <Star className="h-4 w-4" />, show: true },
    { to: "/dashboard/wallet", label: "Wallet", icon: <Wallet className="h-4 w-4" />, show: true },
    { to: "/dashboard/names", label: "Name Service", icon: <AtSign className="h-4 w-4" />, show: true },
    { to: "/dashboard/staking", label: "Staking", icon: <Coins className="h-4 w-4" />, show: true },
  ];

  return (
    <aside className="lg:sticky lg:top-32 h-max space-y-4">
      {/* Context Switcher Card */}
      <div className="rounded-xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-sm">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
          Acting as
        </div>
        <ContextSwitcher
          ctx={ctx}
          types={types}
          onChange={onCtxChange}
          onManage={() => navigate({ to: "/dashboard/staking" })}
          loading={isLoadingTypes}
        />
      </div>

      {/* Navigation */}
      <nav className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="p-2 space-y-0.5">
          {items.filter((i) => i.show).map((item) => {
            const active = item.to === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all ${
                  active 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </div>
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

  if (loading) return <div className="h-10 rounded-lg bg-muted animate-pulse" />;

  if (types.length === 0) {
    return (
      <div className="text-xs text-muted-foreground py-2">
        Pick an account type to get started.
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-semibold hover:border-primary/50 hover:bg-muted/50 transition"
      >
        <span className="flex items-center gap-2">{current.icon}{current.label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute z-20 mt-2 w-full rounded-lg border border-border bg-popover shadow-lg overflow-hidden">
            {types.map((t) => (
              <button
                key={t}
                onClick={() => { onChange(t); setOpen(false); }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-muted transition text-left"
              >
                <span className="flex items-center gap-2">{labels[t].icon}{labels[t].label}</span>
                {t === ctx && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}
            <button
              onClick={() => { setOpen(false); onManage(); }}
              className="w-full px-3 py-2.5 text-xs font-semibold text-primary hover:bg-muted transition border-t border-border text-left"
            >
              + Add another account type
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function UserProfileWidget({ 
  address, 
  profile, 
  wnsName 
}: { 
  address: string; 
  profile: any; 
  wnsName: string | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const displayName = wnsName || profile?.display_name || shortAddress(address);
  const avatarUrl = profile?.avatar_url;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 hover:border-primary/50 hover:shadow-sm transition-all"
      >
        {/* Avatar */}
        <div className="relative">
          {avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt={displayName}
              className="h-8 w-8 rounded-full object-cover ring-2 ring-background"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center ring-2 ring-background">
              <User className="h-4 w-4 text-primary" />
            </div>
          )}
          <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success border-2 border-background" />
        </div>

        {/* Name & Address */}
        <div className="hidden sm:block text-left">
          <div className="text-sm font-semibold leading-tight">
            {displayName}
          </div>
          <div className="text-xs text-muted-foreground font-mono">
            {shortAddress(address)}
          </div>
        </div>

        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Menu */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 rounded-lg border border-border bg-popover shadow-xl overflow-hidden z-50">
            {/* Profile Header */}
            <div className="p-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-3">
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt={displayName}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{displayName}</div>
                  <div className="text-xs text-muted-foreground font-mono truncate">
                    {address}
                  </div>
                </div>
              </div>
              {profile?.title && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {profile.title}
                </div>
              )}
            </div>

            {/* Menu Items */}
            <div className="p-2">
              <button
                onClick={() => {
                  setOpen(false);
                  navigate({ to: "/dashboard/profile" });
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-muted transition text-left"
              >
                <User className="h-4 w-4" />
                Edit Profile
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  navigate({ to: "/dashboard/wallet" });
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-muted transition text-left"
              >
                <Wallet className="h-4 w-4" />
                Wallet
              </button>
              <Link
                to="/profile/$address"
                params={{ address }}
                onClick={() => setOpen(false)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-muted transition text-left"
              >
                <BadgeCheck className="h-4 w-4" />
                View Public Profile
              </Link>
            </div>

            <div className="p-2 border-t border-border">
              <button
                onClick={() => {
                  setOpen(false);
                  // Disconnect wallet logic would go here
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition text-left"
              >
                <LogOut className="h-4 w-4" />
                Disconnect
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
