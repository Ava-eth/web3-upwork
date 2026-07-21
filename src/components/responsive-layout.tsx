import { ReactNode } from "react";
import { MobileNavigation } from "./mobile-navigation";
import { Link } from "@tanstack/react-router";
import { UserConnectButton } from "./wallet-error-modal";
import { useAccount } from "wagmi";
import { isAdminAddress } from "@/lib/admin-config";

interface ResponsiveLayoutProps {
  children: ReactNode;
}

export function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  const { address } = useAccount();
  const isAdmin = address ? isAdminAddress(address) : false;

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Navigation */}
      <header className="hidden lg:block sticky top-0 z-40 bg-background border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="font-display font-black text-2xl hover:text-primary transition">
              WORK CHAIN
            </Link>

            {/* Navigation */}
            <nav className="flex items-center gap-6">
              <Link
                to="/jobs"
                className="text-sm font-medium hover:text-primary transition"
              >
                Browse Jobs
              </Link>
              <Link
                to="/post-job"
                className="text-sm font-medium hover:text-primary transition"
              >
                Post a Job
              </Link>
              {address && (
                <>
                  <Link
                    to="/my-jobs"
                    className="text-sm font-medium hover:text-primary transition"
                  >
                    My Jobs
                  </Link>
                  <Link
                    to="/profile"
                    className="text-sm font-medium hover:text-primary transition"
                  >
                    Profile
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="text-sm font-medium text-primary hover:text-primary/80 transition"
                >
                  Admin
                </Link>
              )}
            </nav>

            {/* Wallet Connect */}
            <UserConnectButton />
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <MobileNavigation />

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)] lg:min-h-[calc(100vh-0rem)]">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 pb-16 sm:pb-0">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Company */}
            <div>
              <h3 className="font-bold mb-4">Company</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/about" className="hover:text-foreground transition">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/careers" className="hover:text-foreground transition">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-foreground transition">
                    Blog
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h3 className="font-bold mb-4">Resources</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/help" className="hover:text-foreground transition">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link to="/docs" className="hover:text-foreground transition">
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link to="/security" className="hover:text-foreground transition">
                    Security
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h3 className="font-bold mb-4">Legal</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/terms" className="hover:text-foreground transition">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-foreground transition">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="hover:text-foreground transition">
                    Cookie Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Social */}
            <div>
              <h3 className="font-bold mb-4">Community</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition">
                    Twitter
                  </a>
                </li>
                <li>
                  <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition">
                    Discord
                  </a>
                </li>
                <li>
                  <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition">
                    GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
            <p>© 2026 WORK CHAIN. The Professional Hiring Infrastructure for Web3.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
