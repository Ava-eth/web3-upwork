import { Link } from "@tanstack/react-router";
import { Lock, Crown } from "lucide-react";

type Props = {
  /** Is the viewer allowed to see the content (premium or owner)? */
  unlocked: boolean;
  label: string;
  description?: string;
  children: React.ReactNode;
  compact?: boolean;
};

export function PremiumLock({ unlocked, label, description, children, compact }: Props) {
  if (unlocked) return <>{children}</>;

  return (
    <div className={`relative rounded-xl border border-dashed border-primary/40 bg-primary/5 ${compact ? "p-4" : "p-6"} overflow-hidden`}>
      <div className="pointer-events-none absolute inset-0 opacity-30 blur-sm select-none">
        {children}
      </div>
      <div className="relative flex flex-col items-start gap-3">
        <div className="flex items-center gap-2 text-primary">
          <Lock className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wide">Premium</span>
        </div>
        <div>
          <div className="font-semibold text-sm">{label}</div>
          {description && <div className="text-xs text-muted-foreground mt-1">{description}</div>}
        </div>
        <Link
          to="/dashboard/staking"
          className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-3 py-1.5 text-xs font-bold hover:opacity-90 transition"
        >
          <Crown className="h-3.5 w-3.5" /> Stake WORK to unlock
        </Link>
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-5">
          {title && <h2 className="font-bold text-lg">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
