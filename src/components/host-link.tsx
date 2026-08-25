import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

interface HostLinkProps {
  to: string;
  className?: string;
  activeClassName?: string;
  onClick?: () => void;
  children: ReactNode;
  "aria-label"?: string;
}

/**
 * Unified SPA navigation — zero cross-origin jumps or wallet session drops.
 */
export function HostLink({ to, className, activeClassName, onClick, children, ...rest }: HostLinkProps) {
  return (
    <Link
      to={to as any}
      className={className}
      onClick={onClick}
      activeProps={activeClassName ? { className: activeClassName } : undefined}
      {...rest}
    >
      {children}
    </Link>
  );
}
