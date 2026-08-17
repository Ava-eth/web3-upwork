import { Link } from "@tanstack/react-router";
import { MapPin, Clock, Briefcase, TrendingUp, Shield, Star } from "lucide-react";
import type { ExtendedJob } from "@/lib/extended-types";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS } from "@/lib/extended-types";
import { formatSalaryRange } from "@/lib/marketplace";

interface ResponsiveJobCardProps {
  job: ExtendedJob;
}

export function ResponsiveJobCard({ job }: ResponsiveJobCardProps) {
  const timeAgo = getTimeAgo(new Date(job.created_at));
  
  return (
    <Link
      to="/jobs/$jobId"
      params={{ jobId: job.id }}
      className="block group"
    >
      <article className="bg-card border border-border rounded-2xl p-5 sm:p-7 transition-all hover:border-foreground/30 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-18px_rgba(0,0,0,0.45)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg sm:text-xl truncate group-hover:text-primary transition">
              {job.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs sm:text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {JOB_TYPE_LABELS[job.job_type]}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {timeAgo}
              </span>
              {job.location_type && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {job.location_type}
                  </span>
                </>
              )}
            </div>
          </div>
          
          {/* Badges */}
          <div className="flex flex-col items-end gap-1.5">
            {job.company_verified && (
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide border border-border bg-muted text-foreground px-2.5 py-1 rounded-full">
                <Shield className="w-3 h-3" />
                <span className="hidden sm:inline">Verified</span>
              </span>
            )}
            {job.escrow_enabled && (
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide border border-border bg-muted text-foreground px-2.5 py-1 rounded-full">
                <Star className="w-3 h-3" />
                <span className="hidden sm:inline">Escrow</span>
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2 sm:line-clamp-3 mb-5 leading-relaxed">
          {job.description}
        </p>

        {/* Tags - Responsive */}
        <div className="flex flex-wrap gap-2 mb-6">
          {job.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 sm:px-3 sm:py-1 bg-muted rounded-full text-xs font-medium"
            >
              {tag}
            </span>
          ))}
          {job.tags.length > 4 && (
            <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-muted rounded-full text-xs font-medium text-muted-foreground">
              +{job.tags.length - 4} more
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-border">
          {/* Budget */}
          <div>
            <div className="text-xl sm:text-2xl font-black text-foreground">
              {job.is_salary_public ? (
                formatSalaryRange(job.salary_range_min, job.salary_range_max, true)
              ) : (
                `$${job.budget_usdc.toLocaleString()}`
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {COMPENSATION_TYPE_LABELS[job.compensation_type]}
              {job.duration_weeks && ` • ${job.duration_weeks} weeks`}
            </div>
          </div>

          {/* Experience Level */}
          {job.experience_level && (
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <span className="capitalize">{job.experience_level}</span>
            </div>
          )}
        </div>

        {/* Mobile-only quick stats */}
        <div className="flex sm:hidden items-center gap-4 mt-5 pt-5 border-t border-border text-xs text-muted-foreground">
          {job.location_type && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {job.location_type}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Briefcase className="w-3 h-3" />
            {job.experience_level || 'Any level'}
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
