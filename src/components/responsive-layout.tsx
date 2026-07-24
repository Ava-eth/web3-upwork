import { ReactNode } from "react";
import { MobileNavigation } from "./mobile-navigation";
import { Link } from "@tanstack/react-router";
import { UserConnectButton } from "./wallet-error-modal";
import { useAccount } from "wagmi";
import { isAdminAddress } from "@/lib/admin-config";
import { Twitter, Github, MessagesSquare } from "lucide-react";
import logoAsset from "@/assets/workchain-logo.png.asset.json";
import { AccountTypeGate } from "./account-type-gate";

interface ResponsiveLayoutProps {
  children: ReactNode;
}

export function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  const { address } = useAccount();
  const isAdmin = address ? isAdminAddress(address) : false;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AccountTypeGate />
      {/* Desktop Navigation */}
      <header className="hidden lg:block sticky top-0 z-40 bg-background/85 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-center justify-between h-16 gap-8">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <img src={logoAsset.url} alt="WorkChain" className="h-8 w-auto" />
            </Link>

            <nav className="flex items-center gap-7 text-sm font-semibold">
              <Link to="/jobs" className="hover:text-primary transition" activeProps={{ className: "text-primary" }}>
                Browse Jobs
              </Link>
              <Link to="/chainhub" className="hover:text-primary transition" activeProps={{ className: "text-primary" }}>
                ChainHub
              </Link>
              <Link to="/post-job" className="hover:text-primary transition" activeProps={{ className: "text-primary" }}>
                Post a Job
              </Link>
              {address && (
                <>
                  <Link to="/dashboard" className="hover:text-primary transition" activeProps={{ className: "text-primary" }}>
                    Dashboard
                  </Link>
                  <Link to="/workspace" className="hover:text-primary transition" activeProps={{ className: "text-primary" }}>
                    Workspace
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link to="/admin" className="text-primary hover:opacity-80 transition">
                  Admin
                </Link>
              )}
            </nav>

            <UserConnectButton />
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <MobileNavigation />

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 pb-16 sm:pb-0">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2">
              <Link to="/" className="inline-flex items-center gap-2">
                <img src={logoAsset.url} alt="WorkChain" className="h-8 w-auto" />
              </Link>
              <p className="mt-4 text-sm text-muted-foreground max-w-xs leading-relaxed">
                The professional hiring infrastructure for Web3. Your wallet is your identity.
              </p>
              <div className="mt-5 flex items-center gap-2">
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <Twitter className="h-4 w-4" />
                </a>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <Github className="h-4 w-4" />
                </a>
                <a href="https://discord.com" target="_blank" rel="noopener noreferrer" aria-label="Discord" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <MessagesSquare className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm">Marketplace</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><Link to="/jobs" className="hover:text-foreground transition">Browse jobs</Link></li>
                <li><Link to="/post-job" className="hover:text-foreground transition">Post a job</Link></li>
                <li><Link to="/dashboard" className="hover:text-foreground transition">Dashboard</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm">Resources</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Help center</a></li>
                <li><a href="#" className="hover:text-foreground transition">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition">Security</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm">Legal</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Terms</a></li>
                <li><a href="#" className="hover:text-foreground transition">Privacy</a></li>
                <li><a href="#" className="hover:text-foreground transition">Cookies</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} WorkChain. All rights reserved.</p>
            <p>Built for Web3 teams, by Web3 builders.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
