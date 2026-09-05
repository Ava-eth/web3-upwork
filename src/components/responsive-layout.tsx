import { ReactNode, useState } from "react";
import { MobileNavigation } from "./mobile-navigation";
import { Link, useHydrated, useRouterState } from "@tanstack/react-router";
import { UserConnectButton } from "./wallet-error-modal";
import { useAccount } from "wagmi";
import { useAdminList } from "@/lib/admin-config";
import { 
  CustomBriefcaseIcon, 
  CustomNavigationIcon, 
  CustomTwitterIcon, 
  CustomGithubIcon, 
  CustomDiscordIcon, 
  CustomChevronDownIcon, 
  CustomLayersIcon, 
  CustomBlocksIcon, 
  WorkCoinIcon, 
  CustomTrophyIcon, 
  CustomExternalLinkIcon 
} from "@/components/icons/workchain-icons";
import logoAsset from "@/assets/workchain-logo.png.asset.json";
import { AccountTypeGate } from "./account-type-gate";
import { HostLink } from "./host-link";
import { isRootHost } from "@/lib/app-host";

interface ResponsiveLayoutProps {
  children: ReactNode;
}

const PRODUCTS = [
  { to: "/errands", label: "⚡ Errands", desc: "Geolocation time-sensitive local errands", icon: CustomNavigationIcon },
  { to: "/docs#network-architecture", label: "Architecture", desc: "Layer stack, OP Stack specs, escrow state machine", icon: CustomLayersIcon },
  { to: "/chain", label: "WorkChain L2", desc: "Explorer, bridge and chain status", icon: CustomBlocksIcon },
  { to: "/work-token", label: "WORK Token", desc: "Supply, utility and gas economics", icon: WorkCoinIcon },
  { to: "/chainhub", label: "ChainHub", desc: "Quests and contribution campaigns", icon: CustomTrophyIcon },
];

export function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  const { address } = useAccount();
  const hydrated = useHydrated();
  const admins = useAdminList();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = Boolean(address && admins.includes(address.toLowerCase()));
  const [productsOpen, setProductsOpen] = useState(false);
  const onRoot = hydrated && isRootHost();
  const inDashboard = pathname.startsWith("/dashboard");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AccountTypeGate />
      {/* Desktop Navigation */}
      <header className="hidden xl:block sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/80 shadow-xs">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-center justify-between h-16 gap-8">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <img src="/workchain-logo.png" alt="WorkChain" className="h-7 sm:h-8 w-auto max-w-[170px] object-contain dark:invert" />
            </Link>

            <nav className="flex items-center gap-6 text-sm font-semibold">
              <div
                className="relative"
                onMouseEnter={() => setProductsOpen(true)}
                onMouseLeave={() => setProductsOpen(false)}
              >
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 hover:bg-muted transition"
                  aria-expanded={productsOpen}
                >
                  Products
                  <CustomChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${productsOpen ? "rotate-180" : ""}`} />
                </button>
                <div
                  className={`absolute left-0 top-full w-[26rem] pt-2 transition-all duration-200 ${
                    productsOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-1 pointer-events-none"
                  }`}
                >
                  <div className="rounded-2xl border border-border bg-card p-2 shadow-lg">
                    {PRODUCTS.map((p) => (
                      <Link
                        key={p.to}
                        to={p.to}
                        onClick={() => setProductsOpen(false)}
                        className="flex items-start gap-3 rounded-xl p-3 hover:bg-muted transition"
                      >
                        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                          <p.icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block">{p.label}</span>
                          <span className="block text-xs font-normal text-muted-foreground">{p.desc}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <HostLink to="/errands" className="whitespace-nowrap rounded-xl px-3 py-2 hover:bg-muted transition font-bold text-amber-600 flex items-center gap-1">
                <CustomNavigationIcon className="h-4 w-4" /> Errands
              </HostLink>
              <Link to="/docs" className="whitespace-nowrap rounded-xl px-3 py-2 hover:bg-muted transition" activeProps={{ className: "text-primary" }}>
                Docs
              </Link>

              {!onRoot && (
                <HostLink
                  to="/get-work"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 hover:bg-muted transition"
                >
                  <WorkCoinIcon className="h-4 w-4" /> Get WORK
                </HostLink>
              )}
              {hydrated && !onRoot && isAdmin && (
                <Link to="/admin" className="rounded-xl px-3 py-2 text-primary hover:bg-muted transition">
                  Admin
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2.5">
              {hydrated && address && (
                <HostLink
                  to="/jobs"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-foreground whitespace-nowrap px-3.5 py-2 text-xs font-bold shadow-xs active-press transition"
                >
                  <CustomBriefcaseIcon className="h-3.5 w-3.5 text-primary" />
                  <span>Find Work</span>
                </HostLink>
              )}
              {!inDashboard && (
                <HostLink
                  to="/dashboard"
                  className="inline-flex items-center rounded-xl bg-foreground text-background whitespace-nowrap px-4 py-2 text-xs font-bold shadow-xs hover:bg-foreground/90 active-press transition"
                >
                  {hydrated && address ? 'Dashboard' : 'Launch app'}
                </HostLink>
              )}
              <UserConnectButton />
            </div>
          </div>
        </div>
      </header>


      {/* Mobile Navigation */}
      <MobileNavigation />

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 pb-16 sm:pb-0">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2">
              <Link to="/" className="inline-flex items-center gap-2">
                <img src="/workchain-logo.png" alt="WorkChain" className="h-7 sm:h-8 w-auto max-w-[170px] object-contain dark:invert" />
              </Link>
              <p className="mt-4 text-sm text-muted-foreground max-w-xs leading-relaxed">
                The sovereign hiring &amp; labor infrastructure for Web3. Your wallet is your identity.
              </p>
              <div className="mt-5 flex items-center gap-2">
                <a href="https://x.com/wrkchain" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <CustomTwitterIcon className="h-4 w-4" />
                </a>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <CustomGithubIcon className="h-4 w-4" />
                </a>
                <a href="https://discord.gg/RWHw3qQXX" target="_blank" rel="noopener noreferrer" aria-label="Discord" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-muted transition">
                  <CustomDiscordIcon className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm text-foreground">Network & L2</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground font-medium">
                <li><Link to="/docs" hash="network-architecture" className="hover:text-foreground transition">Network Architecture</Link></li>
                <li><Link to="/chain" className="hover:text-foreground transition">WorkChain L2 Status</Link></li>
                <li>
                  <a
                    href="https://explorer.workchain.website"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground transition inline-flex items-center gap-1.5 text-primary font-semibold"
                  >
                    Blockscout Explorer <CustomExternalLinkIcon className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li><Link to="/work-token" className="hover:text-foreground transition">WORK Token</Link></li>
                <li><HostLink to="/get-work" className="hover:text-foreground transition">Get WORK Tokens</HostLink></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm text-foreground">Marketplace</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground font-medium">
                <li><HostLink to="/jobs" className="hover:text-foreground transition">Browse Jobs</HostLink></li>
                <li><HostLink to="/post-job" className="hover:text-foreground transition">Post a Job (0% Fee)</HostLink></li>
                <li><HostLink to="/errands" className="hover:text-foreground transition">Local Errands</HostLink></li>
                <li><HostLink to="/dashboard" className="hover:text-foreground transition">User Dashboard</HostLink></li>
                <li><HostLink to="/chainhub" className="hover:text-foreground transition">ChainHub Quests</HostLink></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold mb-4 text-sm text-foreground">Resources & Legal</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground font-medium">
                <li><Link to="/docs" className="hover:text-foreground transition">Documentation</Link></li>
                <li><Link to="/privacy" className="hover:text-foreground transition">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-foreground transition">Terms of Service</Link></li>
                <li><a href="https://discord.gg/RWHw3qQXX" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition">Discord Community</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} WorkChain Protocol · Built on Optimism OP Stack L2. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <a href="https://explorer.workchain.website" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                Explorer <CustomExternalLinkIcon className="h-3 w-3" />
              </a>
              <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
              <Link to="/terms" className="hover:underline">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
