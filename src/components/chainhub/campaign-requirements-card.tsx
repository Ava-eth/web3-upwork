import React from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, XCircle, AlertCircle, ShieldCheck, ArrowRight, Lock, Unlock } from "lucide-react";
import type { RequirementEvaluationReport } from "@/lib/chainhub-requirements";

interface CampaignRequirementsCardProps {
  report?: RequirementEvaluationReport | null;
  isLoading?: boolean;
}

export function CampaignRequirementsCard({ report, isLoading }: CampaignRequirementsCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white/70 dark:bg-[#121620]/70 p-6 space-y-4 animate-pulse">
        <div className="h-6 w-48 bg-muted rounded" />
        <div className="space-y-2">
          <div className="h-10 bg-muted/50 rounded-xl" />
          <div className="h-10 bg-muted/50 rounded-xl" />
        </div>
      </div>
    );
  }

  // If there are zero requirements configured on this campaign, do not show the card (or show simple open badge)
  if (!report || report.totalCount === 0) {
    return null;
  }

  const { isEligible, unmetCount, totalCount, requirements } = report;

  return (
    <div className={`rounded-2xl border p-6 md:p-7 space-y-5 transition shadow-xs ${
      isEligible
        ? "border-emerald-500/30 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.02]"
        : "border-amber-500/30 bg-amber-500/[0.03] dark:bg-amber-500/[0.02]"
    }`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            isEligible ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
          }`}>
            {isEligible ? <Unlock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="font-display font-black text-lg text-foreground tracking-tight">
              Campaign Eligibility Requirements
            </h2>
            <p className="text-xs text-muted-foreground">
              {isEligible
                ? "All requirements satisfied. You are eligible to participate and claim rewards."
                : `You need to satisfy ${unmetCount} requirement${unmetCount === 1 ? "" : "s"} before participating.`}
            </p>
          </div>
        </div>

        <div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isEligible
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
          }`}>
            {isEligible ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Eligible ({totalCount}/{totalCount})
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" /> Missing {unmetCount} of {totalCount}
              </>
            )}
          </span>
        </div>
      </div>

      {/* Requirements List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {requirements.map((req, idx) => (
          <div
            key={req.id || idx}
            className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border transition ${
              req.satisfied
                ? "border-emerald-500/20 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.02]"
                : "border-slate-200 dark:border-border/80 bg-white dark:bg-card/60"
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 shrink-0">
                {req.satisfied ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground truncate">
                  {req.label}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  {req.message}
                </div>
                {req.currentValue !== undefined && req.requiredValue !== undefined && (
                  <div className="mt-1 text-[10px] text-muted-foreground font-mono">
                    Status: <span className="font-semibold text-foreground">{String(req.currentValue)}</span> /{" "}
                    <span>{String(req.requiredValue)}</span>
                  </div>
                )}
              </div>
            </div>

            {!req.satisfied && req.actionUrl && (
              <Link
                to={req.actionUrl as any}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-foreground text-background hover:opacity-90 transition shrink-0 shadow-2xs"
              >
                {req.actionLabel || "Resolve"} <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
