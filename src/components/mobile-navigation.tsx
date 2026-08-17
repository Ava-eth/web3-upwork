import { useState } from "react";
import { Link, useRouterState, useHydrated } from "@tanstack/react-router";
import { Menu, X, Home, Briefcase, FileText, User, Settings, LayoutDashboard, Layers, Coins, Blocks, Trophy, Crown } from "lucide-react";
import { UserConnectButton } from "./wallet-error-modal";
import { useAccount } from "wagmi";
import { isAdminAddress } from "@/lib/admin-config";
import { useAccountRole } from "@/hooks/use-account-role";
import logoAsset from "@/assets/workchain-logo.png.asset.json";

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const { address } = useAccount();
  const role = useAccountRole();
  const router = useRouterState();
  const hydrated = useHydrated();
  const isAdmin = address ? isAdminAddress(address) : false;


  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);

  const isActive = (path: string) => router.location.pathname === path;

  return (
    <>
      {/* Mobile Header */}
      <header className="xl:hidden sticky top-0 z-40 bg-background/90 backdrop-blur border-b border-border">
        <div className="flex items-center justify-between px-4 h-16">
          <Link to="/" className="flex items-center gap-2" onClick={closeMenu}>
            <img src={logoAsset.url} alt="WorkChain" className="h-7 w-auto" />
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <UserConnectButton />
            </div>
            <button
              onClick={toggleMenu}
              className="p-2 hover:bg-muted rounded-md"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Overlay */}
      {isOpen && (
        <div
          className="xl:hidden fixed inset-0 bg-black/60 z-40 top-16"
          onClick={closeMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          xl:hidden fixed top-16 left-0 bottom-0 w-72 bg-background border-r border-border z-50
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <nav className="flex flex-col h-full">
          <div className="sm:hidden p-4 border-b border-border">
            <UserConnectButton />
          </div>

          <div className="flex-1 overflow-y-auto py-4">
            <NavLink to="/" icon={<Home className="w-5 h-5" />} label="Home" isActive={isActive("/")} onClick={closeMenu} />
            <div className="px-4 py-2 mt-3 mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Products</div>
            <NavLink to="/network" icon={<Layers className="w-5 h-5" />} label="Network" isActive={isActive("/network")} onClick={closeMenu} />
            <NavLink to="/chain" icon={<Blocks className="w-5 h-5" />} label="WorkChain L2" isActive={isActive("/chain")} onClick={closeMenu} />
            <NavLink to="/work-token" icon={<Coins className="w-5 h-5" />} label="WORK Token" isActive={isActive("/work-token")} onClick={closeMenu} />
            <NavLink to="/chainhub" icon={<Trophy className="w-5 h-5" />} label="ChainHub" isActive={isActive("/chainhub")} onClick={closeMenu} />
            <div className="px-4 py-2 mt-3 mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">App</div>
            <NavLink to="/get-work" icon={<Coins className="w-5 h-5" />} label="Get WORK" isActive={isActive("/get-work")} onClick={closeMenu} />
            <NavLink to="/dashboard/premium" icon={<Crown className="w-5 h-5" />} label="Go Pro" isActive={isActive("/dashboard/premium")} onClick={closeMenu} />
            <NavLink to="/jobs" icon={<Briefcase className="w-5 h-5" />} label="Marketplace" isActive={isActive("/jobs")} onClick={closeMenu} />
            {role.isFreelancer ? (
              <NavLink to="/dashboard/proposals" icon={<FileText className="w-5 h-5" />} label="My proposals" isActive={isActive("/dashboard/proposals")} onClick={closeMenu} />
            ) : (
              <NavLink to="/post-job" icon={<FileText className="w-5 h-5" />} label="Post a Job" isActive={isActive("/post-job")} onClick={closeMenu} />
            )}

            <NavLink to="/dashboard" icon={<LayoutDashboard className="w-5 h-5" />} label="Launch app" isActive={isActive("/dashboard")} onClick={closeMenu} />


            {hydrated && isAdmin && (
              <>
                <div className="px-4 py-2 mt-4 mb-2">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Admin</div>
                </div>
                <NavLink to="/admin" icon={<Settings className="w-5 h-5" />} label="Admin Panel" isActive={isActive("/admin")} onClick={closeMenu} />
              </>
            )}
          </div>

          <div className="p-4 border-t border-border">
            <div className="text-xs text-muted-foreground">© {new Date().getFullYear()} WorkChain</div>
          </div>
        </nav>
      </aside>

      {/* Bottom Bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-30">
        <div className="flex items-center justify-around h-16">
          <BottomNavLink to="/" icon={<Home className="w-5 h-5" />} label="Home" isActive={isActive("/")} />
          <BottomNavLink to="/jobs" icon={<Briefcase className="w-5 h-5" />} label="Jobs" isActive={isActive("/jobs")} />
          {role.isFreelancer ? (
            <BottomNavLink to="/dashboard/proposals" icon={<FileText className="w-5 h-5" />} label="Bids" isActive={isActive("/dashboard/proposals")} />
          ) : (
            <BottomNavLink to="/post-job" icon={<FileText className="w-5 h-5" />} label="Post" isActive={isActive("/post-job")} />
          )}

          <BottomNavLink to="/dashboard" icon={<User className="w-5 h-5" />} label="Me" isActive={isActive("/dashboard")} />
        </div>
      </nav>

      <div className="sm:hidden h-16" />
    </>
  );
}

interface NavLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  badge?: string;
  onClick?: () => void;
}

function NavLink({ to, icon, label, isActive, badge, onClick }: NavLinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`
        flex items-center gap-3 px-4 py-3 mx-2 rounded-md transition-colors
        ${isActive
          ? 'bg-primary text-primary-foreground font-semibold'
          : 'hover:bg-muted text-muted-foreground hover:text-foreground'
        }
      `}
    >
      {icon}
      <span>{label}</span>
      {badge && (
        <span className="ml-auto text-xs px-2 py-0.5 bg-muted rounded-full">{badge}</span>
      )}
    </Link>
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
      className={`
        flex flex-col items-center justify-center gap-1 px-3 py-2 min-w-0 flex-1
        ${isActive ? 'text-primary' : 'text-muted-foreground'}
      `}
    >
      {icon}
      <span className="text-xs font-medium truncate">{label}</span>
    </Link>
  );
}
