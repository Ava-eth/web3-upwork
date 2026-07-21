import { Link } from "@tanstack/react-router";
import { Search, ShieldCheck, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import logoAsset from "@/assets/revoke-wordmark-black.svg.asset.json";

import { isAdminAddress } from "@/lib/admin-config";
import {
  UserConnectButton,
  openWalletError,
} from "@/components/wallet-error-modal";


const EXTENSION_URL =
  "https://chrome.google.com/webstore/detail/revokecash/nmniboccheadcclilkfkonokbcoceced";

const NAV: { label: string; to: string; external?: boolean }[] = [
  { label: "Extension", to: EXTENSION_URL, external: true },
  { label: "Exploits", to: "/exploits" },
  { label: "Learn", to: "/learn" },
  { label: "FAQ", to: "/faq" },
];

export function SiteHeader() {
  const { isConnected, address } = useAccount();
  const [searchValue, setSearchValue] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) openWalletError();
  };

  const closeMenu = () => setMenuOpen(false);
  const showAdmin = hydrated && isAdminAddress(address);

  return (
    <header className="border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 sm:h-20 flex items-center gap-4 sm:gap-8">
        <Link to="/" className="flex items-center mr-auto min-w-0">
          <img src={logoAsset.url} alt="revoke" className="h-6 sm:h-7 w-auto dark:invert" />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-[15px] font-bold">
          {NAV.map((n) =>
            n.external ? (
              <a
                key={n.label}
                href={n.to}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition"
              >
                {n.label}
              </a>
            ) : (
              <Link
                key={n.label}
                to={n.to}
                className="hover:opacity-70 transition"
                activeProps={{ className: "underline underline-offset-4" }}
              >
                {n.label}
              </Link>
            ),
          )}
          {showAdmin && (
            <Link to="/admin" className="flex items-center gap-1 hover:opacity-70 transition">
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          )}
        </nav>
        <div className="hidden sm:block">
          <UserConnectButton />
        </div>
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-md border border-border hover:bg-muted transition"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-border bg-background">
          <nav className="mx-auto max-w-7xl px-4 py-3 flex flex-col text-[15px] font-bold">
            {NAV.map((n) =>
              n.external ? (
                <a
                  key={n.label}
                  href={n.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  className="py-3 border-b border-border/60 hover:opacity-70 transition"
                >
                  {n.label}
                </a>
              ) : (
                <Link
                  key={n.label}
                  to={n.to}
                  onClick={closeMenu}
                  className="py-3 border-b border-border/60 hover:opacity-70 transition"
                  activeProps={{ className: "underline underline-offset-4" }}
                >
                  {n.label}
                </Link>
              ),
            )}
            {showAdmin && (
              <Link
                to="/admin"
                onClick={closeMenu}
                className="py-3 border-b border-border/60 flex items-center gap-1 hover:opacity-70 transition"
              >
                <ShieldCheck className="h-4 w-4" /> Admin
              </Link>
            )}
            <div className="pt-3">
              <UserConnectButton />
            </div>
          </nav>
        </div>
      )}

      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3">
          <form onSubmit={onSearchSubmit} className="flex items-center gap-3">
            <Search className="h-5 w-5 text-muted-foreground shrink-0" />
            <input
              className="w-full bg-transparent outline-none text-sm sm:text-[15px] placeholder:text-muted-foreground"
              placeholder="Search Accounts by Address or Domain"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onFocus={() => {
                if (!isConnected) openWalletError();
              }}
            />

          </form>
        </div>
      </div>

    </header>
  );
}


const SITE = "https://revoke.support";

type FooterLink = {
  label: string;
  to: string;
  external?: boolean;
  gated?: boolean;
};

export function SiteFooter() {
  const { isConnected } = useAccount();


  const cols: { title: string; links: FooterLink[] }[] = [
    {
      title: "Product",
      links: [
        { label: "Token Approval Checker", to: "/" },
        { label: "Browser Extension", to: EXTENSION_URL, external: true },
        { label: "Exploit Checker", to: "/exploits" },
        { label: "Permit Signature Checker", to: `${SITE}/permit-signatures`, external: true, gated: true },
        { label: "Marketplace Bulk Delister", to: `${SITE}/marketplace-bulk-delister`, external: true, gated: true },
      ],
    },
    {
      title: "Learn",
      links: [
        { label: "Knowledgebase", to: "/learn" },
        { label: "What Are Token Approvals?", to: `${SITE}/learn/approvals/what-are-token-approvals`, external: true },
        { label: "What to Do When Scammed?", to: `${SITE}/learn/wallets/what-to-do-when-scammed`, external: true },
        { label: "FAQ", to: "/faq" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "Blog", to: `${SITE}/blog`, external: true },
        { label: "About Us", to: `${SITE}/about`, external: true },
        { label: "Brand Assets", to: `${SITE}/brand-assets`, external: true },
        { label: "Merchandise", to: `${SITE}/merchandise`, external: true, gated: true },
      ],
    },
    {
      title: "Community",
      links: [
        { label: "Twitter", to: "https://twitter.com/RevokeCash", external: true },
        { label: "Discord", to: "https://discord.gg/revokecash", external: true },
        { label: "GitHub", to: "https://github.com/RevokeCash", external: true },
        { label: "Donate", to: `${SITE}/donate`, external: true, gated: true },
      ],
    },
  ];

  const handleGatedClick = (e: React.MouseEvent, l: FooterLink) => {
    if (!l.gated || isConnected) return;
    e.preventDefault();
    openWalletError();

  };

  const renderLink = (l: FooterLink) => {
    const locked = l.gated && !isConnected;
    const cls = "hover:text-white transition inline-flex items-center gap-1.5" + (locked ? " text-white/50" : "");
    if (l.external) {
      return (
        <a
          href={locked ? "#" : l.to}
          target={locked ? undefined : "_blank"}
          rel="noopener noreferrer"
          onClick={(e) => handleGatedClick(e, l)}
          className={cls}
          title={locked ? "Connect wallet to access" : undefined}
        >
          {l.label}
          {locked && <span aria-hidden className="text-[10px]">🔒</span>}
        </a>
      );
    }
    return (
      <Link to={l.to} onClick={(e) => handleGatedClick(e, l)} className={cls}>
        {l.label}
        {locked && <span aria-hidden className="text-[10px]">🔒</span>}
      </Link>
    );
  };

  return (
    <footer className="mt-16 bg-black text-white">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="font-display font-bold text-lg mb-5">{c.title}</h3>
              <ul className="space-y-3 text-sm text-white/70">
                {c.links.map((l) => (
                  <li key={l.label}>{renderLink(l)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>


        <div className="mt-14 pt-8 border-t border-white/10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="text-sm text-white/70 space-y-2">
            <div>© {new Date().getFullYear()} revoke.support</div>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              <Link to="/learn" className="hover:text-white transition">Acknowledgements</Link>
              <span className="text-white/30">•</span>
              <Link to="/learn" className="hover:text-white transition">Privacy Policy</Link>
              <span className="text-white/30">•</span>
              <Link to="/learn" className="hover:text-white transition">Terms</Link>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm">
              🇬🇧 English
              <span className="text-white/50">▾</span>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm">
              🖥 System
              <span className="text-white/50">▾</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}



export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

