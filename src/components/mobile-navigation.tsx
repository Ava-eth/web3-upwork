import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, Home, Briefcase, FileText, User, Settings, LayoutDashboard } from "lucide-react";
import { UserConnectButton } from "./wallet-error-modal";
import { useAccount } from "wagmi";
import { isAdminAddress } from "@/lib/admin-config";
import logoAsset from "@/assets/workchain-logo.png.asset.json";

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const { address } = useAccount();
  const router = useRouterState();
  const isAdmin = address ? isAdminAddress(address) : false;

  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);

  const isActive = (path: string) => {
    return router.location.pathname === path;
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-background border-b border-border">
        <div className="flex items-center justify-between px-4 h-16">
          <Link to="/" className="font-display font-black text-xl" onClick={closeMenu}>
            WORK CHAIN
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

      {/* Spacer for fixed header */}
      <div className="lg:hidden h-16" />

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40 top-16"
          onClick={closeMenu}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`
          lg:hidden fixed top-16 left-0 bottom-0 w-72 bg-background border-r border-border z-50
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <nav className="flex flex-col h-full">
          {/* Wallet Connection (Mobile only) */}
          <div className="sm:hidden p-4 border-b border-border">
            <UserConnectButton />
          </div>

          {/* Navigation Links */}
          <div className="flex-1 overflow-y-auto py-4">
            <NavLink
              to="/"
              icon={<Home className="w-5 h-5" />}
              label="Home"
              isActive={isActive("/")}
              onClick={closeMenu}
            />
            <NavLink
              to="/jobs"
              icon={<Briefcase className="w-5 h-5" />}
              label="Browse Jobs"
              isActive={isActive("/jobs")}
              onClick={closeMenu}
            />
            <NavLink
              to="/post-job"
              icon={<FileText className="w-5 h-5" />}
              label="Post a Job"
              isActive={isActive("/post-job")}
              onClick={closeMenu}
            />
            {address && (
              <>
                <NavLink
                  to="/profile"
                  icon={<User className="w-5 h-5" />}
                  label="My Profile"
                  isActive={isActive("/profile")}
                  onClick={closeMenu}
                />
                <NavLink
                  to="/my-jobs"
                  icon={<Briefcase className="w-5 h-5" />}
                  label="My Jobs"
                  isActive={isActive("/my-jobs")}
                  onClick={closeMenu}
                />
                <NavLink
                  to="/proposals"
                  icon={<FileText className="w-5 h-5" />}
                  label="My Proposals"
                  isActive={isActive("/proposals")}
                  onClick={closeMenu}
                />
                <NavLink
                  to="/messages"
                  icon={<MessageSquare className="w-5 h-5" />}
                  label="Messages"
                  isActive={isActive("/messages")}
                  badge="Soon"
                  onClick={closeMenu}
                />
              </>
            )}

            {/* Admin Section */}
            {isAdmin && (
              <>
                <div className="px-4 py-2 mt-4 mb-2">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Admin
                  </div>
                </div>
                <NavLink
                  to="/admin"
                  icon={<Settings className="w-5 h-5" />}
                  label="Admin Panel"
                  isActive={isActive("/admin")}
                  onClick={closeMenu}
                />
              </>
            )}
          </div>

          {/* Footer Info */}
          <div className="p-4 border-t border-border">
            <div className="text-xs text-muted-foreground space-y-1">
              <div>© 2026 WORK CHAIN</div>
              <div className="flex gap-3">
                <Link to="/terms" className="hover:text-foreground" onClick={closeMenu}>
                  Terms
                </Link>
                <Link to="/privacy" className="hover:text-foreground" onClick={closeMenu}>
                  Privacy
                </Link>
                <Link to="/help" className="hover:text-foreground" onClick={closeMenu}>
                  Help
                </Link>
              </div>
            </div>
          </div>
        </nav>
      </aside>

      {/* Bottom Navigation Bar (Mobile) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-30">
        <div className="flex items-center justify-around h-16">
          <BottomNavLink to="/" icon={<Home className="w-5 h-5" />} label="Home" isActive={isActive("/")} />
          <BottomNavLink to="/jobs" icon={<Briefcase className="w-5 h-5" />} label="Jobs" isActive={isActive("/jobs")} />
          <BottomNavLink to="/post-job" icon={<FileText className="w-5 h-5" />} label="Post" isActive={isActive("/post-job")} />
          <BottomNavLink to="/profile" icon={<User className="w-5 h-5" />} label="Profile" isActive={isActive("/profile")} />
        </div>
      </nav>

      {/* Spacer for bottom nav */}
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
        <span className="ml-auto text-xs px-2 py-0.5 bg-muted rounded-full">
          {badge}
        </span>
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
