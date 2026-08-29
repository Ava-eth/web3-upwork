import { Link } from "@tanstack/react-router";
import { MapPin, Clock, Briefcase, TrendingUp, ShieldCheck, CheckCircle2, User, Building2, Bookmark, Coins, ArrowRight } from "lucide-react";
import type { ExtendedJob } from "@/lib/extended-types";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS } from "@/lib/extended-types";
import { shortAddress } from "@/lib/marketplace";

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
  const budgetUsdc = Number(job.budget_usdc ?? 500);

  const isEscrowFunded = job.escrow_enabled !== false;
  const isAnonymous = (job as any)?.is_anonymous || !job.client_address;

  return (
    <article className="group relative bg-card border border-border/80 rounded-3xl p-6 sm:p-7 transition-all duration-200 hover:border-primary/60 hover:shadow-md">
      
      {/* Top Meta Line */}
      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
        <span className="flex items-center gap-1.5 font-medium">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Posted {timeAgo}</span>
        </span>

        <div className="flex items-center gap-2">
          {isEscrowFunded && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="h-3 w-3" /> Escrow Funded
            </span>
          )}
          {job.company_verified ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full">
              <ShieldCheck className="h-3 w-3" /> Verified Client
            </span>
          ) : isAnonymous ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
              <User className="h-3 w-3" /> Anonymous
            </span>
          ) : null}
        </div>
      </div>

      {/* Title */}
      <Link
        to="/jobs/$jobId"
        params={{ jobId: job.id }}
        className="block mb-2.5"
      >
        <h3 className="font-display font-bold text-lg sm:text-xl text-foreground group-hover:text-primary transition leading-snug">
          {job.title}
        </h3>
      </Link>

      {/* Sub-header: Budget, Type, Experience Level, Location */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-medium mb-3.5">
        <span className="font-bold text-foreground text-sm">
          {jobTypeLabel} • Est. Budget: ${budgetUsdc.toLocaleString()} USDC
        </span>
        <span>•</span>
        <span className="capitalize">{job.experience_level || "Intermediate"}</span>
        <span>•</span>
        <span className="capitalize flex items-center gap-1">
          <MapPin className="h-3 w-3 text-primary" /> {job.location_type || "Remote"}
        </span>
      </div>

      {/* Description */}
      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
        {job.description}
      </p>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 bg-muted/60 text-foreground/90 rounded-full text-xs font-semibold border border-border/50"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer Details & CTAs */}
      <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>Client: <strong className="font-mono text-foreground">{job.client_address ? shortAddress(job.client_address) : "Anonymous"}</strong></span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/jobs/$jobId"
            params={{ jobId: job.id }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 font-bold text-xs hover:bg-muted transition"
          >
            View Details
          </Link>
          <Link
            to="/jobs/$jobId/apply"
            params={{ jobId: job.id }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background hover:opacity-90 px-4 py-2 font-bold text-xs shadow-xs transition"
          >
            <span>Apply Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
