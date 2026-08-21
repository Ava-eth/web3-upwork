import type { ReactNode } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { appUrl, isRootHost, isSitePath, siteUrl } from "@/lib/app-host";

interface HostLinkProps {
  to: string;
  className?: string;
  activeClassName?: string;
  onClick?: () => void;
  children: ReactNode;
  "aria-label"?: string;
}

/**
 * Renders an internal router <Link> when the target belongs to the current host,
 * and a plain cross-origin <a> when it lives on the other host
 * (app.workchain.website vs workchain.website).
 */
export function HostLink({ to, className, activeClassName, onClick, children, ...rest }: HostLinkProps) {
  const hydrated = useHydrated();
  const onRoot = hydrated && isRootHost();
  const targetIsSite = isSitePath(to);

  if (hydrated && onRoot && !targetIsSite) {
    return (
      <a href={appUrl(to)} className={className} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }

  if (hydrated && !onRoot && targetIsSite && to !== "/" && isProdAppHost()) {
    return (
      <a href={siteUrl(to)} className={className} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link
      to={to}
      className={className}
      onClick={onClick}
      activeProps={activeClassName ? { className: activeClassName } : undefined}
      {...rest}
    >
      {children}
    </Link>
  );
}

function isProdAppHost() {
  return typeof window !== "undefined" && window.location.hostname === "app.workchain.website";
}
