import React, { useState } from "react";
import { Plus, Trash2, Shield, Coins, Award, Globe, Users, Briefcase, Clock, FileCheck, CheckCircle2, ChevronDown } from "lucide-react";
import {
  REQUIREMENT_METADATA,
  type RequirementConfig,
  type RequirementRule,
  type RequirementType,
} from "@/lib/chainhub-requirements";

interface CampaignRequirementsEditorProps {
  requirements: Array<Omit<RequirementRule, "campaign_id">>;
  onChange: (reqs: Array<Omit<RequirementRule, "campaign_id">>) => void;
}

export function CampaignRequirementsEditor({ requirements, onChange }: CampaignRequirementsEditorProps) {
  const [selectedType, setSelectedType] = useState<RequirementType>("KYC_VERIFIED");

  const handleAddRequirement = (type: RequirementType) => {
    // Avoid adding duplicate requirement types if already added (except specific tasks)
    if (type !== "SPECIFIC_TASK_COMPLETED" && requirements.some((r) => r.type === type)) {
      return;
    }

    const meta = REQUIREMENT_METADATA[type];
    const newReq: Omit<RequirementRule, "campaign_id"> = {
      type,
      config: { ...meta.defaultConfig },
      operator: "AND",
      is_active: true,
      order_index: requirements.length,
    };

    onChange([...requirements, newReq]);
  };

  const handleRemoveRequirement = (index: number) => {
    onChange(requirements.filter((_, i) => i !== index));
  };

  const handleConfigChange = (index: number, patch: Partial<RequirementConfig>) => {
    const updated = [...requirements];
    updated[index] = {
      ...updated[index],
      config: {
        ...updated[index].config,
        ...patch,
      },
    };
    onChange(updated);
  };

  const availableTypes = (Object.keys(REQUIREMENT_METADATA) as RequirementType[]).filter(
    (t) => t === "SPECIFIC_TASK_COMPLETED" || !requirements.some((r) => r.type === t),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-foreground">Eligibility &amp; Gating Requirements</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Users must satisfy all configured criteria before they can participate or claim rewards.
          </div>
        </div>

        {availableTypes.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as RequirementType)}
              className="text-xs h-9 px-3 rounded-lg border border-border bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
            >
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {REQUIREMENT_METADATA[t]?.label || t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleAddRequirement(selectedType)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-bold bg-foreground text-background hover:opacity-90 transition shadow-2xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Requirement
            </button>
          </div>
        )}
      </div>

      {/* Requirements List */}
      {requirements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-6 text-center">
          <div className="text-xs text-muted-foreground">
            No requirements configured. This campaign will be <span className="font-semibold text-foreground">open to all users</span>.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {requirements.map((req, idx) => {
            const meta = REQUIREMENT_METADATA[req.type];
            return (
              <div
                key={idx}
                className="rounded-xl border border-border bg-card p-4 space-y-3 transition shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary text-xs font-black">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-sm text-foreground">{meta?.label || req.type}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveRequirement(idx)}
                    className="text-muted-foreground hover:text-destructive transition p-1"
                    title="Remove Requirement"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-muted-foreground">{meta?.shortDescription}</p>

                {/* Specific Threshold Configuration Fields */}
                {req.type === "HOLD_TOKEN" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Token Balance (WORK)</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumAmount ?? 1000}
                        onChange={(e) => handleConfigChange(idx, { minimumAmount: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="10000"
                      />
                    </div>
                  </div>
                )}

                {req.type === "STAKE_TOKEN" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Staked (WORK)</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumStaked ?? 500}
                        onChange={(e) => handleConfigChange(idx, { minimumStaked: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="5000"
                      />
                    </div>
                  </div>
                )}

                {req.type === "COMPLETED_TASKS" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Tasks Completed</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumCompleted ?? 5}
                        onChange={(e) => handleConfigChange(idx, { minimumCompleted: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="10"
                      />
                    </div>
                  </div>
                )}

                {req.type === "COMPLETED_JOBS" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Jobs Completed</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumCompleted ?? 2}
                        onChange={(e) => handleConfigChange(idx, { minimumCompleted: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="5"
                      />
                    </div>
                  </div>
                )}

                {req.type === "COMPLETED_ERRANDS" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Errands Completed</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumCompleted ?? 2}
                        onChange={(e) => handleConfigChange(idx, { minimumCompleted: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="5"
                      />
                    </div>
                  </div>
                )}

                {req.type === "ACCOUNT_AGE" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Account Age (Days)</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumDays ?? 14}
                        onChange={(e) => handleConfigChange(idx, { minimumDays: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="30"
                      />
                    </div>
                  </div>
                )}

                {req.type === "MIN_REPUTATION" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Minimum Reputation Points</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={req.config.minimumPoints ?? 100}
                        onChange={(e) => handleConfigChange(idx, { minimumPoints: Number(e.target.value) })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="500"
                      />
                    </div>
                  </div>
                )}

                {req.type === "WORK_DOMAIN_REQUIRED" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Specific Domain (Optional)</label>
                      <input
                        type="text"
                        value={req.config.specificDomain ?? ""}
                        onChange={(e) => handleConfigChange(idx, { specificDomain: e.target.value })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="Leave blank for any .work domain"
                      />
                    </div>
                  </div>
                )}

                {req.type === "SPECIFIC_TASK_COMPLETED" && (
                  <div className="pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Prerequisite Task Title / ID</label>
                      <input
                        type="text"
                        value={req.config.taskTitle ?? ""}
                        onChange={(e) => handleConfigChange(idx, { taskTitle: e.target.value })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="e.g. WorkChain Introduction"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Task UUID (Optional)</label>
                      <input
                        type="text"
                        value={req.config.taskId ?? ""}
                        onChange={(e) => handleConfigChange(idx, { taskId: e.target.value })}
                        className="mt-1 w-full h-8 px-2.5 text-xs rounded-lg border border-border bg-background"
                        placeholder="Task ID"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
