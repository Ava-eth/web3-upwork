import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { WalletProvider } from "@/components/wallet-provider";
import { HostGuard } from "@/components/host-guard";
import { Toaster } from "@/components/ui/sonner";
import { SecurityIntegrityGuard } from "@/components/security-integrity-guard";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { name: "description", content: "WorkChain is a purpose-built sovereign blockchain with an embedded Web3 freelance marketplace. 0% platform commissions, upfront smart contract escrow, near-zero gas fees, and sovereign .work usernames." },
      { name: "keywords", content: "Web3 freelance, crypto jobs, smart contract escrow, blockchain marketplace, Solidity developers, remote crypto gigs, WorkChain, WORK token" },
      { name: "author", content: "WorkChain Protocol" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "WorkChain" },
      { property: "og:title", content: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { property: "og:description", content: "A sovereign OP Stack L2 for work: portable reputation, WORK-token gas, chain-neutral settlement, and on-chain escrow coordination." },
      { property: "og:url", content: "https://workchain.website" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:creator", content: "@wrkchain" },
      { name: "twitter:title", content: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { name: "twitter:description", content: "A sovereign OP Stack L2 for work: portable reputation, WORK-token gas, chain-neutral settlement, and on-chain escrow coordination." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48 64x64" },
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "64x64" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "canonical", href: "https://workchain.website" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://workchain.website/#organization",
              "name": "WorkChain",
              "url": "https://workchain.website",
              "logo": "https://workchain.website/workchain-logo.png",
              "sameAs": [
                "https://x.com/wrkchain",
                "https://github.com",
                "https://discord.gg/RWHw3qQXX"
              ],
              "description": "Sovereign network for the Web3 labor economy and decentralized freelance coordination."
            },
            {
              "@type": "WebSite",
              "@id": "https://workchain.website/#website",
              "url": "https://workchain.website",
              "name": "WorkChain",
              "publisher": { "@id": "https://workchain.website/#organization" },
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://workchain.website/jobs?search={search_term_string}",
                "query-input": "required name=search_term_string"
              }
            }
          ]
        })
      }
    ]
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <Outlet />
        <HostGuard />
        <SecurityIntegrityGuard />
        <Toaster position="top-right" richColors />
      </WalletProvider>
    </QueryClientProvider>
  );
}
