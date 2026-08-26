import { Link } from "@tanstack/react-router";
import { MapPin, Clock, Briefcase, TrendingUp, ShieldCheck, Shield, Star, CheckCircle2, User, Building2, Gavel } from "lucide-react";
import type { ExtendedJob } from "@/lib/extended-types";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS } from "@/lib/extended-types";
import { formatSalaryRange, shortAddress } from "@/lib/marketplace";

interface ResponsiveJobCardProps {
  job: ExtendedJob;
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

export function ResponsiveJobCard({ job }: ResponsiveJobCardProps) {
  const timeAgo = getTimeAgo(new Date(job.created_at || Date.now()));
  const tags = Array.isArray(job.tags) ? job.tags : [];
  const jobTypeLabel = (job.job_type && JOB_TYPE_LABELS[job.job_type]) || "Freelance Contract";
  const compensationLabel = (job.compensation_type && COMPENSATION_TYPE_LABELS[job.compensation_type]) || "Fixed WORK / USDC";
  const budgetUsdc = Number(job.budget_usdc ?? 0);

  // Escrow status: Funded if budget > 0 or escrow enabled
  const isEscrowFunded = job.escrow_enabled !== false && budgetUsdc > 0;

  // Client Track Record simulation/database values
  const clientPostedCount = (job as any)?.client_jobs_count ?? 3;
  const clientHiredCount = (job as any)?.client_hires_count ?? 2;
  const clientAppealsCount = (job as any)?.client_appeals_count ?? 0;
  const isAnonymous = (job as any)?.is_anonymous || !job.client_address;

  return (
    <Link
      to="/jobs/$jobId"
      params={{ jobId: job.id }}
      className="block group cursor-pointer touch-manipulation select-none"
    >
      <article className="bg-card border border-border rounded-2xl p-5 sm:p-7 transition-all group-hover:border-primary/50 group-hover:shadow-md active:scale-[0.995]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              {/* Escrow Funded Badge */}
              {isEscrowFunded ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> Escrow Funded (${budgetUsdc.toLocaleString()})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                  Unfunded Escrow
                </span>
              )}

              {/* Verified vs Anonymous Organisation */}
              {isAnonymous ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground bg-muted border border-border px-2.5 py-0.5 rounded-full">
                  <User className="w-3 h-3" /> Anonymous Client
                </span>
              ) : job.company_verified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" /> Verified Organisation
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-muted/60 border border-border px-2 py-0.5 rounded-full">
                  <Building2 className="w-3 h-3" /> Client Account
                </span>
              )}
            </div>

            <h3 className="font-bold text-lg sm:text-xl truncate group-hover:text-primary transition">
              {job.title}
            </h3>

            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {jobTypeLabel}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {timeAgo}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 capitalize">
                <MapPin className="w-3 h-3 text-primary" />
                {job.location_type || "Remote"}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xl sm:text-2xl font-black text-foreground">
              ${budgetUsdc.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground uppercase font-bold">
              {compensationLabel}
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2 sm:line-clamp-3 mb-4 leading-relaxed">
          {job.description}
        </p>

        {/* Client Track Record Sub-Bar */}
        <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground mb-4">
          <div className="flex items-center gap-3">
            <span>Posted by: <strong className="text-foreground font-mono">{job.client_address ? shortAddress(job.client_address) : "Anonymous"}</strong></span>
            <span>•</span>
            <span>{clientPostedCount} jobs posted</span>
            <span>•</span>
            <span>{clientHiredCount} hires ({Math.round((clientHiredCount / Math.max(1, clientPostedCount)) * 100)}% hire rate)</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-emerald-600">
            <Gavel className="w-3 h-3" /> {clientAppealsCount === 0 ? "0 Disputes / Appeals" : `${clientAppealsCount} Disputes`}
          </div>
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 bg-muted rounded-full text-xs font-medium"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border text-xs">
          <span className="text-muted-foreground">
            Bond: <strong>${(job.bond_usd ?? 0.5).toFixed(2)} USD</strong> (30% Treasury • 70% Stakers)
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-foreground text-background px-4 py-2 font-bold shadow-sm transition group-hover:bg-primary group-hover:text-primary-foreground">
            Apply Now →
          </span>
        </div>
      </article>
    </Link>
  );
}
