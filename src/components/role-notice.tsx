import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";

/** Soft, non-blocking explanation shown when a wallet's account type can't perform an action. */
export function RoleNotice({
  title,
  body,
  actionLabel,
  actionTo,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Lock className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h3 className="font-bold text-base">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          {actionLabel && actionTo && (
            <Link
              to={actionTo}
              className="mt-4 inline-flex items-center rounded-xl bg-foreground px-4 py-2 text-sm font-bold text-background transition hover:-translate-y-px hover:shadow-md"
            >
              {actionLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
