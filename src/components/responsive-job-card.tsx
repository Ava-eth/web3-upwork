import { Link } from "@tanstack/react-router";
import { MapPin, Clock, Briefcase, TrendingUp, ShieldCheck, CheckCircle2, User, Building2, Bookmark, Flame, Coins } from "lucide-react";
import type { ExtendedJob } from "@/lib/extended-types";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS } from "@/lib/extended-types";
import { shortAddress } from "@/lib/marketplace";
import { bondUsdToWork } from "@/lib/apply-fees";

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
  const jobTypeLabel = (job.job_type && JOB_TYPE_LABELS[job.job_type]) || "Fixed Price";
  const budgetWork = Number(job.budget_usdc ?? 5000); // Settled in WORK on testnet
  const bondWork = Math.round(bondUsdToWork(Number(job.bond_usd ?? 0.5)));

  const isEscrowFunded = job.escrow_enabled !== false;
  const isAnonymous = (job as any)?.is_anonymous || !job.client_address;

  return (
    <article className="group relative bg-card border border-border/80 rounded-2xl p-6 sm:p-7 transition-all duration-200 hover:border-primary/60 hover:shadow-md hover:bg-card/90">
      
      {/* Top Meta Line: Time & Verified Payment */}
      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Posted {timeAgo}</span>
        </span>

        <div className="flex items-center gap-2">
          {isEscrowFunded && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
              <CheckCircle2 className="h-3 w-3" /> WORK Escrow Funded
            </span>
          )}
          {job.company_verified ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
              <ShieldCheck className="h-3 w-3" /> Verified Organisation
            </span>
          ) : isAnonymous ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
              <User className="h-3 w-3" /> Anonymous
            </span>
          ) : null}
        </div>
      </div>

      {/* Upwork-Style Title */}
      <Link
        to="/jobs/$jobId"
        params={{ jobId: job.id }}
        className="block mb-2"
      >
        <h3 className="font-display font-bold text-lg sm:text-xl text-foreground group-hover:text-primary transition leading-snug">
          {job.title}
        </h3>
      </Link>

      {/* Upwork-Style Sub-header: Budget, Type, Experience Level */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-medium mb-3">
        <span className="font-bold text-foreground">
          {jobTypeLabel} - Est. Budget: {budgetWork.toLocaleString()} WORK
        </span>
        <span>•</span>
        <span className="capitalize">{job.experience_level || "Intermediate"}</span>
        <span>•</span>
        <span className="capitalize flex items-center gap-1">
          <MapPin className="h-3 w-3 text-primary" /> {job.location_type || "Remote"}
        </span>
      </div>

      {/* Description Snippet */}
      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
        {job.description}
      </p>

      {/* Skills Pill Badges */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 bg-muted/60 hover:bg-muted text-foreground/90 rounded-full text-xs font-semibold border border-border/50 transition"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Upwork-Style Footer Sub-bar */}
      <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        
        {/* Client details & Real stats */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <span>Client: <strong className="font-mono text-foreground">{job.client_address ? shortAddress(job.client_address) : "Anonymous"}</strong></span>
          <span>•</span>
          <span>
            Application Bond: <strong className="text-primary font-bold">{bondWork.toLocaleString()} WORK</strong> (30% Treasury • 70% Stakers)
          </span>
        </div>

        {/* Action Button */}
        <Link
          to="/jobs/$jobId/apply"
          params={{ jobId: job.id }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background hover:bg-primary hover:text-primary-foreground px-4 py-2 font-bold text-xs shadow-sm transition"
        >
          Apply Now ({bondWork} WORK) →
        </Link>
      </div>
    </article>
  );
}
