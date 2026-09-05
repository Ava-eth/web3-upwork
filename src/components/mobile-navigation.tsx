import { useEffect, useState } from "react";
import { Link, useRouterState, useHydrated } from "@tanstack/react-router";
import { useAccount } from "wagmi";
import {
  CustomHamburgerIcon,
  CustomCloseIcon,
  CustomHomeIcon,
  CustomBriefcaseIcon,
  CustomFileTextIcon,
  CustomUserIcon,
  CustomSettingsIcon,
  CustomDashboardIcon,
  CustomLayersIcon,
  WorkCoinIcon,
  CustomBlocksIcon,
  CustomTrophyIcon,
  CustomBookOpenIcon,
  CustomChevronDownIcon,
  CustomNavigationIcon,
  CustomAtSignIcon,
  CustomPlusIcon,
  CustomShieldIcon,
  CustomZapIcon,
} from "@/components/icons/workchain-icons";
import { UserConnectButton } from "./wallet-error-modal";
import { HostLink } from "./host-link";
import { useAdminList } from "@/lib/admin-config";
import { useAccountRole } from "@/hooks/use-account-role";
import { isRootHost } from "@/lib/app-host";

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(true);
  const [networkOpen, setNetworkOpen] = useState(false);
  const [identityOpen, setIdentityOpen] = useState(false);

  const { address } = useAccount();
  const admins = useAdminList();
  const role = useAccountRole();
  const router = useRouterState();
  const hydrated = useHydrated();
  const isAdmin = Boolean(address && admins.includes(address.toLowerCase()));
  const onRoot = hydrated && isRootHost();

  const pathname = router.location.pathname;
  const closeMenu = () => setIsOpen(false);
  const isActive = (path: string) => pathname === path;

  // Close drawer on navigation
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Lock body scroll
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  return (
    <>
      {/* Mobile Header */}
      <header className="xl:hidden sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-4 sm:h-16">
          <Link to="/" className="flex items-center gap-2" onClick={closeMenu}>
            <img src="/workchain-logo.png" alt="WorkChain" className="h-7 sm:h-8 w-auto max-w-[170px] object-contain dark:invert" />
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <UserConnectButton />
            </div>
            <button
              onClick={() => setIsOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs transition hover:bg-muted active:scale-95 cursor-pointer active-press"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
            >
              {isOpen ? <CustomCloseIcon className="h-4 w-4" /> : <CustomHamburgerIcon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Overlay */}
      <div
        onClick={closeMenu}
        className={`xl:hidden fixed inset-0 top-14 z-40 bg-foreground/30 backdrop-blur-xs transition-opacity duration-200 sm:top-16 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer */}
      <aside
        className={`xl:hidden fixed bottom-0 right-0 top-14 z-50 w-[20rem] max-w-[88vw] border-l border-border bg-card shadow-2xl transition-transform duration-300 ease-out sm:top-16 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <nav className="flex h-full flex-col">
          <div className="border-b border-border p-3 sm:hidden">
            <UserConnectButton />
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            <NavLink to="/" icon={<CustomHomeIcon className="h-4 w-4" />} label="Home" isActive={isActive("/")} onClick={closeMenu} />

            {/* Accordion 1: Marketplace & Tasks */}
            <div className="rounded-2xl border border-border/80 bg-background/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setProductsOpen((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-muted transition cursor-pointer active-press"
              >
                <span className="flex items-center gap-2">
                  <CustomBriefcaseIcon className="h-4 w-4 text-primary" /> Products &amp; Tasks
                </span>
                <CustomChevronDownIcon className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${productsOpen ? "rotate-180" : ""}`} />
              </button>

              {productsOpen && (
                <div className="p-1.5 space-y-1 border-t border-border/60 bg-card">
                  <NavLink to="/errands" icon={<CustomNavigationIcon className="h-4 w-4 text-amber-500" />} label="⚡ Errands (Local Bounties)" isActive={isActive("/errands")} onClick={closeMenu} />
                  <NavLink to="/jobs" icon={<CustomBriefcaseIcon className="h-4 w-4" />} label="Find Work (Marketplace)" isActive={isActive("/jobs")} onClick={closeMenu} />
                  <NavLink to="/post-job" icon={<CustomPlusIcon className="h-4 w-4" />} label="Post a Job / Bounty" isActive={isActive("/post-job")} onClick={closeMenu} />
                  <NavLink to="/chainhub" icon={<CustomTrophyIcon className="h-4 w-4 text-amber-500" />} label="ChainHub Quests &amp; Referrals" isActive={isActive("/chainhub")} onClick={closeMenu} />
                </div>
              )}
            </div>

            {/* Accordion 2: Network & Layer 2 */}
            <div className="rounded-2xl border border-border/80 bg-background/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setNetworkOpen((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-muted transition cursor-pointer active-press"
              >
                <span className="flex items-center gap-2">
                  <CustomLayersIcon className="h-4 w-4 text-primary" /> Network &amp; L2
                </span>
                <CustomChevronDownIcon className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${networkOpen ? "rotate-180" : ""}`} />
              </button>

              {networkOpen && (
                <div className="p-1.5 space-y-1 border-t border-border/60 bg-card">
                  <NavLink to="/docs#network-architecture" icon={<CustomLayersIcon className="h-4 w-4" />} label="Architecture" isActive={isActive("/docs")} onClick={closeMenu} />
                  <NavLink to="/chain" icon={<CustomBlocksIcon className="h-4 w-4" />} label="WorkChain L2 Status" isActive={isActive("/chain")} onClick={closeMenu} />
                  <NavLink to="/work-token" icon={<WorkCoinIcon className="h-4 w-4" />} label="WORK Token" isActive={isActive("/work-token")} onClick={closeMenu} />
                  <NavLink to="/get-work" icon={<WorkCoinIcon className="h-4 w-4 text-emerald-500" />} label="Get WORK (Swap / Faucet)" isActive={isActive("/get-work")} onClick={closeMenu} />
                  <NavLink to="/docs" icon={<CustomBookOpenIcon className="h-4 w-4" />} label="Protocol Documentation" isActive={isActive("/docs")} onClick={closeMenu} />
                </div>
              )}
            </div>

            {/* Accordion 3: Identity & Staking */}
            <div className="rounded-2xl border border-border/80 bg-background/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setIdentityOpen((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-muted transition cursor-pointer active-press"
              >
                <span className="flex items-center gap-2">
                  <CustomShieldIcon className="h-4 w-4 text-primary" /> Identity &amp; Staking
                </span>
                <CustomChevronDownIcon className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${identityOpen ? "rotate-180" : ""}`} />
              </button>

              {identityOpen && (
                <div className="p-1.5 space-y-1 border-t border-border/60 bg-card">
                  <NavLink to="/dashboard/names" icon={<CustomAtSignIcon className="h-4 w-4 text-primary" />} label="WNS Sovereign Domains (.work)" isActive={isActive("/dashboard/names")} onClick={closeMenu} />
                  <NavLink to="/dashboard/staking" icon={<WorkCoinIcon className="h-4 w-4 text-primary" />} label="Stake WORK &amp; Perks" isActive={isActive("/dashboard/staking")} onClick={closeMenu} />
                  <NavLink to="/dashboard/reputation" icon={<CustomTrophyIcon className="h-4 w-4" />} label="Reputation &amp; Badges" isActive={isActive("/dashboard/reputation")} onClick={closeMenu} />
                </div>
              )}
            </div>

            {hydrated && isAdmin && (
              <div className="pt-2">
                <NavLink to="/admin" icon={<CustomSettingsIcon className="h-4 w-4 text-primary" />} label="Admin Dashboard" isActive={isActive("/admin")} onClick={closeMenu} />
              </div>
            )}
          </div>

          <div className="border-t border-border p-3 space-y-2">
            <HostLink
              to="/dashboard"
              onClick={closeMenu}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-90 active-press"
            >
              <CustomDashboardIcon className="h-4 w-4" />
              <span>{hydrated && address ? 'Open Dashboard' : 'Launch app'}</span>
            </HostLink>

            <p className="text-center text-[10px] text-muted-foreground">© {new Date().getFullYear()} WorkChain Protocol</p>
          </div>
        </nav>
      </aside>

      {/* Bottom Bar — app surface only */}
      {!onRoot && (
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-around pb-[env(safe-area-inset-bottom)]">
            <BottomNavLink to="/" icon={<CustomHomeIcon className="h-4 w-4" />} label="Home" isActive={isActive("/")} />
            <BottomNavLink to="/jobs" icon={<CustomBriefcaseIcon className="h-4 w-4" />} label="Jobs" isActive={isActive("/jobs")} />
            <BottomNavLink to="/errands" icon={<CustomNavigationIcon className="h-4 w-4 text-amber-500" />} label="Errands" isActive={isActive("/errands")} />
            <BottomNavLink to="/dashboard" icon={<CustomUserIcon className="h-4 w-4" />} label="Dashboard" isActive={isActive("/dashboard")} />
          </div>
        </nav>
      )}
    </>
  );
}

interface NavLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick?: () => void;
}

function NavLink({ to, icon, label, isActive, onClick }: NavLinkProps) {
  return (
    <HostLink
      to={to}
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
        isActive
          ? "bg-foreground text-background font-bold shadow-xs"
          : "text-foreground/80 hover:bg-muted hover:text-foreground"
      }`}
    >
      {icon}
      <span>{label}</span>
    </HostLink>
  );
}

interface BottomNavLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
}

function BottomNavLink({ to, icon, label, isActive }: BottomNavLinkProps) {
  return (
    <Link
      to={to}
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-2 py-1.5 transition ${
        isActive ? "text-foreground font-bold" : "text-muted-foreground"
      }`}
    >
      {icon}
      <span className="truncate text-[10px] font-medium">{label}</span>
    </Link>
  );
}
