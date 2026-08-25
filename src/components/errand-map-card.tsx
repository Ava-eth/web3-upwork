import { MapPin, ShieldAlert, ShieldCheck, Clock, Navigation } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ExtendedJob } from "@/lib/extended-types";

interface ErrandMapCardProps {
  job: ExtendedJob;
  userDistanceKm?: number;
  isVpnFlagged?: boolean;
}

export function ErrandMapCard({ job, userDistanceKm, isVpnFlagged }: ErrandMapCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:border-primary/50 transition">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <Navigation className="h-3 w-3" /> Errand • Time-Sensitive
            </span>
            {isVpnFlagged ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                <ShieldAlert className="h-3 w-3" /> VPN Warning
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <ShieldCheck className="h-3 w-3" /> Verified Location
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display font-black text-xl text-foreground">{job.title}</h3>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xl font-black text-foreground">${Number(job.budget_usdc).toLocaleString()}</div>
          <div className="text-[10px] text-muted-foreground uppercase font-bold">Fixed Reward</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground line-clamp-2">{job.description}</p>

      <div className="mt-4 pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 text-muted-foreground">
          {userDistanceKm !== undefined && (
            <span className="flex items-center gap-1 font-bold text-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" /> {userDistanceKm} km away
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> 24h Auto-Release
          </span>
        </div>

        <Link
          to="/jobs/$jobId"
          params={{ jobId: job.id }}
          className="rounded-xl bg-foreground px-4 py-2 text-xs font-bold text-background transition hover:opacity-90"
        >
          View &amp; Accept Errand →
        </Link>
      </div>
    </div>
  );
}
