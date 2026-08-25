import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import {
  LayoutDashboard, User, Briefcase, FileText, Star, BadgeCheck,
  Building2, Crown, ChevronDown, Check, Trophy, Gavel, Coins, EyeOff, Wallet, MessageSquare, AtSign,
  Settings, LogOut, Search, Compass, ChevronRight, Moon, Sun, Menu, X
} from "lucide-react";

import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { getAccountTypes, getProfile, shortAddress, type AccountType } from "@/lib/marketplace";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";
import { getProStakeThreshold } from "@/lib/premium";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "WorkChain Dashboard — Sovereign Web3 Labor Workspace" },
      { name: "description", content: "Your WorkChain workspace: proposals, projects, reputation, WNS identity, staking and wallet." },
      { property: "og:image", content: "https://workchain.website/workchain-logo.png" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardLayout,
});

const CONTEXT_KEY = "workchain.dashboard.context";

export type DashboardContext = AccountType;

function DashboardLayout() {
  const { address, isConnected } = useAccount();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  // Get the preferred WNS label
  const wnsLabel = getPreferredWnsLabel();
  const wnsName = wnsLabel ? fullName(wnsLabel) : profile?.wns_domain || null;

  const [ctx, setCtx] = useState<DashboardContext>("freelancer");

  useEffect(() => {
    if (types.length === 0) return;
    const stored = typeof window !== "undefined" ? (localStorage.getItem(CONTEXT_KEY) as DashboardContext | null) : null;
    if (stored && types.includes(stored)) {
      setCtx(stored);
    } else if (types[0]) {
      setCtx(types[0]);
    }
  }, [types.length]);

  const changeCtx = (c: DashboardContext) => {
    setCtx(c);
    if (typeof window !== "undefined") localStorage.setItem(CONTEXT_KEY, c);
  };

  if (!isConnected || !address) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Wallet className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-display font-black text-3xl tracking-tight">Connect your Web3 Wallet</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
            Sign in with MetaMask, Rainbow, Rabby, or Coinbase Wallet to open your WorkChain workspace.
          </p>
          <div className="mt-6 flex justify-center"><UserConnectButton /></div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 lg:py-8">
        {/* Mobile Sidebar Toggle Button */}
        <div className="lg:hidden mb-4 flex items-center justify-between bg-card border border-border rounded-2xl p-3 shadow-sm">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="flex items-center gap-2 text-sm font-bold text-foreground"
          >
            <Menu className="h-5 w-5 text-primary" />
            <span>Open Workspace Menu</span>
          </button>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
            {ctx.toUpperCase()}
          </span>
        </div>

        {/* Mobile Sidebar Modal Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileSidebarOpen(false)} />
            <div className="relative w-80 max-w-[85vw] bg-card border-r border-border h-full overflow-y-auto p-4 flex flex-col justify-between z-50">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <img src="/workchain-logo.png" alt="WorkChain" className="h-7 w-auto bg-black p-1 rounded-lg" />
                    <span className="font-black text-lg">WorkChain</span>
                  </div>
                  <button onClick={() => setMobileSidebarOpen(false)} className="p-1 rounded-lg hover:bg-muted">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <DashboardSidebar
                  address={address}
                  types={types}
                  ctx={ctx}
                  onCtxChange={changeCtx}
                  isPremium={!!profile?.is_premium}
                  isLoadingTypes={isLoading}
                  profile={profile}
                  wnsName={wnsName}
                  onCloseMobile={() => setMobileSidebarOpen(false)}
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-[280px_1fr] gap-6 lg:gap-8">
          {/* Desktop Mockup-Styled Dark Sidebar */}
          <aside className="hidden lg:block lg:sticky lg:top-24 h-max">
            <DashboardSidebar
              address={address}
              types={types}
              ctx={ctx}
              onCtxChange={changeCtx}
              isPremium={!!profile?.is_premium}
              isLoadingTypes={isLoading}
              profile={profile}
              wnsName={wnsName}
            />
          </aside>

          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}

function DashboardSidebar({
  address,
  types,
  ctx,
  onCtxChange,
  isPremium,
  isLoadingTypes,
  profile,
  wnsName,
  onCloseMobile,
}: {
  address: string;
  types: AccountType[];
  ctx: DashboardContext;
  onCtxChange: (c: DashboardContext) => void;
  isPremium: boolean;
  isLoadingTypes: boolean;
  profile: any;
  wnsName: string | null | undefined;
  onCloseMobile?: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(true);

  const displayName = wnsName || profile?.display_name || shortAddress(address);
  const avatarUrl = profile?.avatar_url;
  const proThreshold = getProStakeThreshold();

  const items = [
    { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4.5 w-4.5" />, show: true },
    { to: "/jobs", label: "Find Work", icon: <Compass className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/jobs", label: "My Projects", icon: <Briefcase className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/proposals", label: "Proposals", icon: <FileText className="h-4.5 w-4.5" />, show: ctx === "freelancer" },
    { to: "/dashboard/workspace", label: "Contracts", icon: <Building2 className="h-4.5 w-4.5" />, show: ctx === "client" },
    { to: "/dashboard/wallet", label: "Payments", icon: <Wallet className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/reputation", label: "Reputation", icon: <Star className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/staking", label: "Staking", icon: <Coins className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/names", label: "WNS Identity", icon: <AtSign className="h-4.5 w-4.5" />, show: true },
    { to: "/dashboard/inbox", label: "Messages", icon: <MessageSquare className="h-4.5 w-4.5" />, show: true },
  ];

  return (
    <div className="rounded-3xl border border-border bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-6">
      {/* Mockup Top Brand Header */}
      <div className="flex items-center gap-3 px-2 pt-1">
        <img src="/workchain-logo.png" alt="WorkChain" className="h-9 w-auto bg-black p-1 rounded-xl ring-1 ring-slate-800" />
        <div>
          <h2 className="font-display font-black text-lg text-white leading-tight">WorkChain</h2>
          <p className="text-[11px] font-medium text-slate-400">Work. Earn. Grow.</p>
        </div>
      </div>

      {/* User Profile Card (Mockup Style) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="h-10 w-10 rounded-full object-cover ring-2 ring-blue-500/50" />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm ring-2 ring-blue-500/30">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-bold text-xs text-slate-100 truncate">{displayName}</span>
              <BadgeCheck className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            </div>
            <span className="text-[10px] text-slate-400 block truncate">
              {ctx === "freelancer" ? "Verified Freelancer" : "Verified Client"}
            </span>
          </div>
        </div>

        <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
      </div>

      {/* Navigation List */}
      <nav className="space-y-1">
        {items.filter((i) => i.show).map((item) => {
          const active = item.to === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => onCloseMobile?.()}
              className={`flex items-center justify-between rounded-xl px-4 py-3 text-xs font-semibold transition-all ${
                active
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              }`}
            >
              <div className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Upgrade to Pro Card (Mockup Style - Linked to Staking) */}
      {!isPremium && (
        <Link
          to="/dashboard/staking"
          onClick={() => onCloseMobile?.()}
          className="group block rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-slate-900 to-slate-900 p-4 transition hover:border-amber-500/60"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <Crown className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-100">Upgrade to Pro</div>
                <div className="text-[10px] text-slate-400">Stake {proThreshold.toLocaleString()} WORK</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      )}

      {/* Dark Mode Switch (Mockup Style) */}
      <div className="flex items-center justify-between px-2 pt-2 border-t border-slate-900 text-xs">
        <div className="flex items-center gap-2 text-slate-400 font-semibold">
          {darkMode ? <Moon className="h-4 w-4 text-blue-400" /> : <Sun className="h-4 w-4 text-amber-400" />}
          <span>Dark Mode</span>
        </div>
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
            darkMode ? "bg-blue-600 justify-end" : "bg-slate-800 justify-start"
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow-md" />
        </button>
      </div>
    </div>
  );
}
