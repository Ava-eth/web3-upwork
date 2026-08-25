import { useEffect, useState } from "react";
import { Link, useRouterState, useHydrated } from "@tanstack/react-router";
import { useAccount } from "wagmi";
import {
  X,
  Home,
  Briefcase,
  FileText,
  User,
  Settings,
  LayoutDashboard,
  Layers,
  Coins,
  Blocks,
  Trophy,
  BookOpen,
  LayoutGrid,
  ChevronDown,
} from "lucide-react";
import { UserConnectButton } from "./wallet-error-modal";
import { HostLink } from "./host-link";
import { useAdminList } from "@/lib/admin-config";
import { useAccountRole } from "@/hooks/use-account-role";
import { isRootHost } from "@/lib/app-host";
import logoAsset from "@/assets/workchain-logo.png.asset.json";

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(true);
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

  // Close the drawer whenever navigation lands on a new route.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Lock body scroll while the drawer is open.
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
            <img src="/workchain-logo.png" alt="WorkChain" className="h-7 w-auto max-w-[150px] object-contain dark:invert" />
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <UserConnectButton />
            </div>
            <button
              onClick={() => setIsOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-sm transition hover:bg-muted active:scale-95"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-5 w-5" /> : <LayoutGrid className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Overlay */}
      <div
        onClick={closeMenu}
        className={`xl:hidden fixed inset-0 top-14 z-40 bg-foreground/30 backdrop-blur-sm transition-opacity duration-200 sm:top-16 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer */}
      <aside
        className={`xl:hidden fixed bottom-0 right-0 top-14 z-50 w-[19rem] max-w-[86vw] border-l border-border bg-card shadow-2xl transition-transform duration-300 ease-out sm:top-16 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <nav className="flex h-full flex-col">
          <div className="border-b border-border p-4 sm:hidden">
            <UserConnectButton />
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-3">
            <NavLink to="/" icon={<Home className="h-[18px] w-[18px]" />} label="Home" isActive={isActive("/")} onClick={closeMenu} />

            <button
              type="button"
              onClick={() => setProductsOpen((v) => !v)}
              className="mt-2 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-muted"
            >
              <span className="flex items-center gap-3">
                <Layers className="h-[18px] w-[18px]" /> Network
              </span>
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${productsOpen ? "rotate-180" : ""}`} />
            </button>
            <div
              className={`grid transition-all duration-300 ease-out ${
                productsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="space-y-1 overflow-hidden pl-3">
                <NavLink to="/network" icon={<Layers className="h-[18px] w-[18px]" />} label="Architecture" isActive={isActive("/network")} onClick={closeMenu} />
                <NavLink to="/chain" icon={<Blocks className="h-[18px] w-[18px]" />} label="WorkChain L2" isActive={isActive("/chain")} onClick={closeMenu} />
                <NavLink to="/work-token" icon={<Coins className="h-[18px] w-[18px]" />} label="WORK Token" isActive={isActive("/work-token")} onClick={closeMenu} />
                <NavLink to="/docs" icon={<BookOpen className="h-[18px] w-[18px]" />} label="Docs" isActive={isActive("/docs")} onClick={closeMenu} />
              </div>
            </div>

            {!onRoot && (
              <>
                <SectionLabel>App</SectionLabel>
                <NavLink to="/get-work" icon={<Coins className="h-[18px] w-[18px]" />} label="Get WORK" isActive={isActive("/get-work")} onClick={closeMenu} />
                <NavLink to="/jobs" icon={<Briefcase className="h-[18px] w-[18px]" />} label="Marketplace" isActive={isActive("/jobs")} onClick={closeMenu} />
                <NavLink to="/chainhub" icon={<Trophy className="h-[18px] w-[18px]" />} label="ChainHub" isActive={isActive("/chainhub")} onClick={closeMenu} />
                {role.isFreelancer ? (
                  <NavLink to="/dashboard/proposals" icon={<FileText className="h-[18px] w-[18px]" />} label="My proposals" isActive={isActive("/dashboard/proposals")} onClick={closeMenu} />
                ) : (
                  <NavLink to="/post-job" icon={<FileText className="h-[18px] w-[18px]" />} label="Post a job" isActive={isActive("/post-job")} onClick={closeMenu} />
                )}
                <NavLink to="/dashboard/staking" icon={<Coins className="h-[18px] w-[18px]" />} label="Stake WORK" isActive={isActive("/dashboard/staking")} onClick={closeMenu} />

                {hydrated && isAdmin && (
                  <>
                    <SectionLabel>Admin</SectionLabel>
                    <NavLink to="/admin" icon={<Settings className="h-[18px] w-[18px]" />} label="Admin panel" isActive={isActive("/admin")} onClick={closeMenu} />
                  </>
                )}
              </>
            )}
          </div>

          <div className="border-t border-border p-3">
            {!pathname.startsWith("/dashboard") && (
              <HostLink
                to="/dashboard"
                onClick={closeMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:shadow-md"
              >
                <LayoutDashboard className="h-4 w-4" /> {hydrated && address ? 'Dashboard' : 'Launch app'}
              </HostLink>
            )}
            <p className={`text-center text-xs text-muted-foreground ${pathname.startsWith("/dashboard") ? "mt-0" : "mt-3"}`}>© {new Date().getFullYear()} WorkChain</p>
          </div>
        </nav>
      </aside>

      {/* Bottom Bar — app surface only */}
      {!onRoot && (
        <>
          <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/95 backdrop-blur">
            <div className="flex h-16 items-center justify-around pb-[env(safe-area-inset-bottom)]">
              <BottomNavLink to="/" icon={<Home className="h-5 w-5" />} label="Home" isActive={isActive("/")} />
              <BottomNavLink to="/jobs" icon={<Briefcase className="h-5 w-5" />} label="Jobs" isActive={isActive("/jobs")} />
              {role.isFreelancer ? (
                <BottomNavLink to="/dashboard/proposals" icon={<FileText className="h-5 w-5" />} label="Bids" isActive={isActive("/dashboard/proposals")} />
              ) : (
                <BottomNavLink to="/post-job" icon={<FileText className="h-5 w-5" />} label="Post" isActive={isActive("/post-job")} />
              )}
              <BottomNavLink to="/dashboard" icon={<User className="h-5 w-5" />} label="Me" isActive={isActive("/dashboard")} />
            </div>
          </nav>
        </>

      )}
    </>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{children}</div>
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
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
        isActive
          ? "bg-muted font-bold text-foreground"
          : "font-semibold text-foreground/80 hover:bg-muted hover:text-foreground"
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
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-3 py-2 transition ${
        isActive ? "text-foreground" : "text-muted-foreground"
      }`}
    >
      {icon}
      <span className="truncate text-[11px] font-semibold">{label}</span>
    </Link>
  );
}
