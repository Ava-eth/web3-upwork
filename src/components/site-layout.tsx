import { Link } from "@tanstack/react-router";
import { Menu, X, Blocks } from "lucide-react";
import { useState, type ReactNode } from "react";
import { UserConnectButton } from "@/components/wallet-error-modal";

const NAV: { label: string; to: string }[] = [
  { label: "Browse jobs", to: "/jobs" },
  { label: "Post a job", to: "/post-job" },
  { label: "Dashboard", to: "/dashboard" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2 mr-auto min-w-0 group">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
            <Blocks className="h-5 w-5" />
          </span>
          <span className="font-display font-black tracking-tight text-lg sm:text-xl">
            WORK<span className="text-primary">CHAIN</span>
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={n.to}
              className="hover:opacity-70 transition"
              activeProps={{ className: "text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden sm:block">
          <UserConnectButton />
        </div>
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-md border border-border hover:bg-muted transition"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-border bg-background">
          <nav className="mx-auto max-w-7xl px-4 py-3 flex flex-col text-sm font-semibold">
            {NAV.map((n) => (
              <Link
                key={n.label}
                to={n.to}
                onClick={closeMenu}
                className="py-3 border-b border-border/60 hover:opacity-70 transition"
              >
                {n.label}
              </Link>
            ))}
            <div className="pt-3">
              <UserConnectButton />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-12 flex flex-col md:flex-row md:items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <Blocks className="h-4 w-4" />
          <span className="font-semibold text-foreground">WORK CHAIN</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
        <div>The Web3 freelance marketplace. Your wallet is your identity.</div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
