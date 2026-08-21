import { useEffect } from "react";
import { useRouterState, useNavigate } from "@tanstack/react-router";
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

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isRootHost()) {
      if (!isSitePath(pathname)) {
        window.location.replace(appUrl(pathname + window.location.search));
      }
      return;
    }

    if (window.location.hostname === "app.workchain.website" && pathname === "/") {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [pathname, navigate]);

  return null;
}
