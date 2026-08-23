import { useEffect } from "react";
import { useRouterState, useNavigate } from "@tanstack/react-router";
import { useAccount } from "wagmi";
import { appUrl, isRootHost, isSitePath } from "@/lib/app-host";

/**
 * Keeps the two hosts honest:
 *  - root domain only serves the homepage and network/protocol pages; anything
 *    else is handed over to app.workchain.website.
 *  - the app subdomain opens straight into the dashboard.
 */
export function HostGuard() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { isConnected } = useAccount();

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isRootHost()) {
      // A connected wallet belongs on the product surface. Use one hard,
      // cross-origin hand-off; the app host never runs this branch, preventing
      // the dashboard redirect/reload loop.
      if (isConnected) {
        window.location.replace(appUrl("/dashboard"));
        return;
      }
      if (!isSitePath(pathname)) {
        window.location.replace(appUrl(pathname + window.location.search));
      }
      return;
    }

    if (window.location.hostname === "app.workchain.website" && pathname === "/") {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [pathname, navigate, isConnected]);

  return null;
}
