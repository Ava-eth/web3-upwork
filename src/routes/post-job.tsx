import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { createJob } from "@/lib/marketplace";
import { openWalletError, UserConnectButton } from "@/components/wallet-error-modal";
import { RoleNotice } from "@/components/role-notice";
import { useAccountRole } from "@/hooks/use-account-role";


export const Route = createFileRoute("/post-job")({
  head: () => ({
    meta: [
      { title: "Post a job — WORK CHAIN" },
      { name: "description", content: "Post a Web3 freelance job. Pay in USDC. Reach on-chain talent globally." },
      { property: "og:title", content: "Post a job — WORK CHAIN" },
      { property: "og:url", content: "/post-job" },
    ],
    links: [{ rel: "canonical", href: "/post-job" }],
  }),
  component: PostJobPage,
});

function PostJobPage() {
  const { address, isConnected } = useAccount();
  const role = useAccountRole();

  const navigate = useNavigate();
  const qc = useQueryClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // New fields for comprehensive job posting
  const [contractType, setContractType] = useState<"fixed" | "hourly">("fixed");
  const [hourlyRateMin, setHourlyRateMin] = useState("");
  const [hourlyRateMax, setHourlyRateMax] = useState("");
  const [jobType, setJobType] = useState("freelance");
  const [experienceLevel, setExperienceLevel] = useState("mid");
  const [location, setLocation] = useState("remote");
  const [duration, setDuration] = useState("");
  const [currency, setCurrency] = useState("USDC");
  const [organizationId, setOrganizationId] = useState("");

  const create = useMutation({
    mutationFn: createJob,
    onSuccess: (job) => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      navigate({ to: "/jobs/$jobId", params: { jobId: job.id } });
    },
    onError: (e: Error) => setError(e.message),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isConnected || !address) {
      openWalletError();
      return;
    }
    
    // Validation based on contract type
    if (contractType === "fixed") {
      const budgetNum = Number(budget);
      if (!title.trim() || !description.trim() || !Number.isFinite(budgetNum) || budgetNum < 0) {
        setError("Please fill in all fields with a valid budget.");
        return;
      }
    } else {
      const minRate = Number(hourlyRateMin);
      const maxRate = Number(hourlyRateMax);
      if (!title.trim() || !description.trim() || !Number.isFinite(minRate) || !Number.isFinite(maxRate) || minRate < 0 || maxRate < minRate) {
        setError("Please fill in all fields with valid hourly rates (min must be less than max).");
        return;
      }
    }
    
    create.mutate({
      client_address: address,
      title: title.trim().slice(0, 140),
      description: description.trim().slice(0, 5000),
      budget_usdc: contractType === "fixed" ? Number(budget) : null,
      hourly_rate_min: contractType === "hourly" ? Number(hourlyRateMin) : null,
      hourly_rate_max: contractType === "hourly" ? Number(hourlyRateMax) : null,
      contract_type: contractType,
      job_type: jobType,
      experience_level: experienceLevel,
      location,
      duration_weeks: duration ? Number(duration) : null,
      currency,
      organization_id: organizationId || null,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
    });
  };

  if (isConnected && !role.isLoading && !role.canPostJobs) {
    return (
      <ResponsiveLayout>
        <section className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-20">
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Post a job</h1>
          <div className="mt-6">
            {role.isFreelancer ? (
              <RoleNotice
                title="Freelancer accounts can't post jobs"
                body="You're signed in with a freelancer account, which is for finding and bidding on work. Add a client (or anonymous) account to hire on WORK CHAIN — your reputation and wallet stay the same."
                actionLabel="Add a client account"
                actionTo="/dashboard/premium"
              />
            ) : (
              <RoleNotice
                title="Choose an account type first"
                body="Pick a client or anonymous account to start hiring. Freelancer accounts are limited to applying for work."
                actionLabel="Open dashboard"
                actionTo="/dashboard"
              />
            )}
          </div>
        </section>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12">
        <h1 className="font-display font-black text-4xl md:text-5xl tracking-tight">Post a job</h1>
        <p className="mt-2 text-muted-foreground">
          Reach thousands of on-chain freelancers. Budgets are quoted in USDC.
        </p>

        {!isConnected && (
          <div className="mt-8 rounded-xl border border-border bg-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">Connect your wallet to post a job.</div>
            <UserConnectButton />
          </div>
        )}


        <form onSubmit={onSubmit} className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-6">
          {/* Basic Information */}
          <div className="space-y-6">
            <h2 className="font-bold text-lg">Basic Information</h2>
            
            <div>
              <label className="text-sm font-semibold">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="e.g. Solidity dev for ERC-4626 vault audit"
              />
            </div>
            
            <div>
              <label className="text-sm font-semibold">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={8}
                maxLength={5000}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="Scope, deliverables, timeline, and any relevant context."
              />
            </div>
          </div>

          {/* Job Type & Contract */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="font-bold text-lg">Job Details</h2>
            
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-semibold">Contract Type</label>
                <select
                  value={contractType}
                  onChange={(e) => setContractType(e.target.value as "fixed" | "hourly")}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="fixed">Fixed Price</option>
                  <option value="hourly">Hourly Rate</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm font-semibold">Job Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="freelance">Freelance/Contract</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="dao-contributor">DAO Contributor</option>
                  <option value="grants">Grants</option>
                  <option value="bounty">Bounty</option>
                  <option value="campaign">Campaign</option>
                  <option value="ambassador">Ambassador</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="advisory">Advisory</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm font-semibold">Experience Level</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="entry">Entry Level</option>
                  <option value="mid">Mid Level</option>
                  <option value="senior">Senior</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold">Location</label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm font-semibold">Duration (weeks)</label>
                <input
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  placeholder="e.g. 8"
                />
              </div>
            </div>
          </div>

          {/* Compensation */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="font-bold text-lg">Compensation</h2>
            
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-semibold">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="USDC">USDC</option>
                  <option value="USDT">USDT</option>
                  <option value="ETH">ETH</option>
                  <option value="DAI">DAI</option>
                </select>
              </div>
              
              {contractType === "fixed" ? (
                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold">Total Budget ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    placeholder="5000"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-sm font-semibold">Min Hourly Rate ({currency})</label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={hourlyRateMin}
                      onChange={(e) => setHourlyRateMin(e.target.value)}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                      placeholder="50"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Max Hourly Rate ({currency})</label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={hourlyRateMax}
                      onChange={(e) => setHourlyRateMax(e.target.value)}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                      placeholder="100"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="font-bold text-lg">Skills & Requirements</h2>
            
            <div>
              <label className="text-sm font-semibold">Required Skills (comma separated)</label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="Solidity, Foundry, DeFi, Security Auditing"
              />
              <p className="mt-1 text-xs text-muted-foreground">Add up to 8 skills</p>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          
          <button
            type="submit"
            disabled={create.isPending}
            className="rounded-md bg-foreground text-background px-6 py-3 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
          >
            {create.isPending ? "Publishing…" : "Publish job"}
          </button>
        </form>
      </section>
    </ResponsiveLayout>
  );
}
