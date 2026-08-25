import { Link } from "@tanstack/react-router";
import { MapPin, Clock, Briefcase, TrendingUp, Shield, Star } from "lucide-react";
import type { ExtendedJob } from "@/lib/extended-types";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS } from "@/lib/extended-types";
import { formatSalaryRange } from "@/lib/marketplace";

interface ResponsiveJobCardProps {
  job: ExtendedJob;
}

export function ResponsiveJobCard({ job }: ResponsiveJobCardProps) {
  const timeAgo = getTimeAgo(new Date(job.created_at || Date.now()));
  const tags = Array.isArray(job.tags) ? job.tags : [];
  const jobTypeLabel = (job.job_type && JOB_TYPE_LABELS[job.job_type]) || "Freelance Contract";
  const compensationLabel = (job.compensation_type && COMPENSATION_TYPE_LABELS[job.compensation_type]) || "Fixed WORK / USDC";
  const budgetUsdc = Number(job.budget_usdc ?? 0);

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
            <h3 className="font-bold text-lg sm:text-xl truncate group-hover:text-primary transition">
              {job.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs sm:text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {jobTypeLabel}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {timeAgo}
              </span>
              {job.location_type && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:flex items-center gap-1 capitalize">
                    <MapPin className="w-3 h-3" />
                    {job.location_type}
                  </span>
                </>
              )}
            </div>
          </div>
          
          {/* Badges */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {job.company_verified && (
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide border border-border bg-muted text-foreground px-2.5 py-1 rounded-full">
                <Shield className="w-3 h-3 text-primary" />
                <span className="hidden sm:inline">Verified</span>
              </span>
            )}
            {job.escrow_enabled && (
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide border border-primary/30 bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                <Star className="w-3 h-3 fill-primary text-primary" />
                <span className="hidden sm:inline">WORK Escrow</span>
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2 sm:line-clamp-3 mb-5 leading-relaxed">
          {job.description}
        </p>

        {/* Tags - Responsive */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 bg-muted rounded-full text-xs font-medium"
              >
                {tag}
              </span>
            ))}
            {tags.length > 4 && (
              <span className="px-2.5 py-1 bg-muted rounded-full text-xs font-medium text-muted-foreground">
                +{tags.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-border">
          {/* Budget */}
          <div>
            <div className="text-xl sm:text-2xl font-black text-foreground">
              {job.is_salary_public && job.salary_range_min ? (
                formatSalaryRange(job.salary_range_min, job.salary_range_max, true)
              ) : (
                `$${budgetUsdc.toLocaleString()}`
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {compensationLabel}
              {job.duration_weeks && ` • ${job.duration_weeks} weeks`}
            </div>
          </div>

          {/* Experience Level & Apply CTA */}
          <div className="flex items-center gap-3">
            {job.experience_level && (
              <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className="capitalize font-semibold text-foreground">{job.experience_level}</span>
              </div>
            )}
            <span className="inline-flex items-center gap-1 rounded-xl bg-foreground text-background px-4 py-2 text-xs font-bold shadow-sm transition group-hover:bg-primary group-hover:text-primary-foreground">
              Apply Now →
            </span>
          </div>
        </div>

        {/* Mobile-only quick stats */}
        <div className="flex sm:hidden items-center justify-between gap-4 mt-4 pt-4 border-t border-border/60 text-xs text-muted-foreground">
          {job.location_type && (
            <span className="flex items-center gap-1 capitalize font-medium">
              <MapPin className="w-3 h-3 text-primary" />
              {job.location_type}
            </span>
          )}
          <span className="flex items-center gap-1 font-bold text-primary">
            View Details & Apply →
          </span>
        </div>
      </article>
    </Link>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
