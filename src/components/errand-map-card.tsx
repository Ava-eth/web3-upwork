import { MapPin, ShieldAlert, ShieldCheck, Clock, Navigation, CheckCircle2, User, Building2, Zap } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ExtendedJob } from "@/lib/extended-types";

interface ErrandMapCardProps {
  job: ExtendedJob;
  userDistanceKm?: number;
  isVpnFlagged?: boolean;
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function ErrandMapCard({ job, userDistanceKm, isVpnFlagged }: ErrandMapCardProps) {
  const timeAgo = getTimeAgo(new Date(job.created_at || Date.now()));
  const budgetUsdc = Number(job.budget_usdc ?? 50);
  const isAnonymous = (job as any)?.is_anonymous || !job.client_address;
  const priority = (job as any)?.priority || "high";

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:border-primary/50 transition space-y-4">
      {/* Header & Badges */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Escrow Funded Badge */}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <CheckCircle2 className="h-3 w-3" /> Escrow Funded (${budgetUsdc.toLocaleString()} USDC)
            </span>

            {/* Priority Badge */}
            {priority === "high" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 px-2.5 py-0.5 text-[10px] font-black uppercase">
                <Zap className="h-3 w-3" /> Urgent Priority
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-600 px-2.5 py-0.5 text-[10px] font-black uppercase">
                Standard Priority
              </span>
            )}

            {/* Poster Identity */}
            {isAnonymous ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-full">
                <User className="h-3 w-3" /> Anonymous Poster
              </span>
            ) : job.company_verified ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                <ShieldCheck className="h-3 w-3" /> Verified Organisation
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <ShieldCheck className="h-3 w-3" /> Verified Human
              </span>
            )}
          </div>

          <h3 className="font-display font-black text-xl text-foreground">{job.title}</h3>
        </div>

        <div className="text-right shrink-0">
          <div className="text-2xl font-black text-foreground">${budgetUsdc.toLocaleString()}</div>
          <div className="text-[10px] text-muted-foreground uppercase font-bold">Escrow Locked</div>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{job.description}</p>

      {/* Footer Info */}
      <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 text-muted-foreground">
          {userDistanceKm !== undefined && (
            <span className="flex items-center gap-1 font-bold text-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" /> {userDistanceKm} km away
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> Posted {timeAgo}
          </span>
          <span className="flex items-center gap-1 capitalize">
            <MapPin className="h-3.5 w-3.5 text-primary" /> {job.location_type || "On-site"}
          </span>
        </div>

        <Link
          to="/jobs/$jobId"
          params={{ jobId: job.id }}
          className="rounded-xl bg-foreground px-4 py-2 text-xs font-bold text-background transition hover:opacity-90 shadow-sm"
        >
          View &amp; Accept Errand →
        </Link>
      </div>
    </div>
  );
}
