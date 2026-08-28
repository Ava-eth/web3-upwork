import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { getProfile } from "@/lib/marketplace";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { createJob } from "@/lib/marketplace";
import { openWalletError, UserConnectButton } from "@/components/wallet-error-modal";
import { RoleNotice } from "@/components/role-notice";
import { useAccountRole } from "@/hooks/use-account-role";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { chargeJobPostingFee, refundJobPostingFee, postingCost } from "@/lib/wallet.functions";
import { BOND_USD_MIN, BOND_USD_MAX, DEFAULT_BOND_USD, clampBondUsd } from "@/lib/apply-fees";


export const Route = createFileRoute("/post-job")({
  validateSearch: (search: Record<string, unknown>) => ({
    type: (search.type as string) || "freelance",
  }),
  head: () => ({
    meta: [
      { title: "Post a job — WORK CHAIN" },
      { name: "description", content: "Post a Web3 freelance job. Pay in USDC. Reach on-chain talent globally." },
      { property: "og:title", content: "Post a job — WORK CHAIN" },
      { property: "og:url", content: "https://app.workchain.website/post-job" },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/post-job" }],
  }),
  component: PostJobPage,
});

function PostJobPage() {
  const { address, isConnected } = useAccount();
  const role = useAccountRole();
  const search = Route.useSearch();

  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
  });

  const isPro = Boolean(
    profile?.is_premium ||
    stakingStatus?.isPro ||
    ((profile?.work_staked ?? 0) >= 3000 && (profile?.kyc_verified_at || profile?.kyc_attestation))
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // New fields for comprehensive job posting
  const [contractType, setContractType] = useState<"fixed" | "hourly">("fixed");
  const [hourlyRateMin, setHourlyRateMin] = useState("");
  const [hourlyRateMax, setHourlyRateMax] = useState("");
  const [jobType, setJobType] = useState(search.type === "errand" ? "errand" : "freelance");
  const [experienceLevel, setExperienceLevel] = useState("mid");
  const [location, setLocation] = useState("remote");
  const [duration, setDuration] = useState("");
  const [currency, setCurrency] = useState("USDC");
  const [organizationId, setOrganizationId] = useState("");
  const [bondUsd, setBondUsd] = useState(String(DEFAULT_BOND_USD));
  const [responseWindow, setResponseWindow] = useState("14");
  const [timeoutAction, setTimeoutAction] = useState<"auto_release" | "auto_appeal">("auto_release");

  const runPostingCost = useServerFn(postingCost);
  const runChargeFee = useServerFn(chargeJobPostingFee);
  const runRefundFee = useServerFn(refundJobPostingFee);

  const { data: listingCost } = useQuery({
    queryKey: ["posting-cost", address],
    queryFn: () => runPostingCost({ data: { wallet: address! } }),
    enabled: !!address,
  });

  const create = useMutation({
    mutationFn: async (payload: Parameters<typeof createJob>[0]) => {
      const charged = await runChargeFee({ data: { wallet: payload.client_address } });
      try {
        return await createJob(payload);
      } catch (e) {
        await runRefundFee({ data: { wallet: payload.client_address, amount: charged.total } });
        throw e;
      }
    },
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
      bond_usd: clampBondUsd(Number(bondUsd)),
      response_window_days: Math.max(3, Math.min(30, Number(responseWindow) || 14)),
      timeout_action: timeoutAction,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
    });
  };

  // Errands & Jobs are open to all Pro members (freelancers & clients)
  const canPostThis = role.canPostJobs || isPro || jobType === "errand";

  if (isConnected && !role.isLoading && !canPostThis) {
    return (
      <ResponsiveLayout>
        <section className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-20">
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Post a Job or Errand</h1>
          <div className="mt-6">
            {jobType === "errand" || search.type === "errand" ? (
              <RoleNotice
                title="Pro Membership Required to Post Errands"
                body="Posting local errands and physical bounties is open to both freelancers and clients who have active Pro membership (Stake 3,000 WORK + KYC)."
                actionLabel="Upgrade to Pro"
                actionTo="/dashboard/staking"
              />
            ) : role.isFreelancer ? (
              <RoleNotice
                title="Pro Membership or Client Account Required"
                body="You're signed in with a freelancer account. To post jobs or errands, upgrade to Pro membership (Stake 3,000 WORK) or switch to a client account."
                actionLabel="Upgrade to Pro in Staking"
                actionTo="/dashboard/staking"
              />
            ) : (
              <RoleNotice
                title="Choose an account type first"
                body="Pick a client account or upgrade to Pro to start hiring and posting errands."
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
                  <option value="errand">⚡ Errand (Geolocation / Time-Sensitive)</option>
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
                <label className="text-sm font-semibold flex items-center justify-between">
                  <span>Settlement Currency</span>
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">Testnet Escrow</span>
                </label>
                <select
                  value="WORK"
                  disabled
                  className="mt-1 w-full rounded-md border border-border bg-muted px-3 py-2 text-sm font-bold text-foreground outline-none cursor-not-allowed"
                >
                  <option value="WORK">WORK (Native WorkChain Token)</option>
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">Multi-chain USDC escrow will be available on Mainnet.</p>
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

          {/* Protocol settings */}
          <div className="space-y-6 pt-6 border-t border-border">
            <div>
              <h2 className="font-bold text-lg">Application bond & response window</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                You set the bond every applicant pays. Bonds are non-refundable by protocol rule —
                30% sent to protocol treasury, 70% redistributed to active WORK stakers.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-semibold">Application bond (USD)</label>
                <input
                  type="number"
                  min={BOND_USD_MIN}
                  max={BOND_USD_MAX}
                  step="0.01"
                  value={bondUsd}
                  onChange={(e) => setBondUsd(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-bold outline-none focus:border-primary"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  ${BOND_USD_MIN.toFixed(2)} – ${BOND_USD_MAX.toFixed(2)} USD (≈ {((Number(bondUsd) || 0.5) / 0.002).toLocaleString()} WORK).
                </p>
                <span className="text-[10px] text-primary font-bold">30% Treasury • 70% to Stakers</span>
              </div>

              <div>
                <label className="text-sm font-semibold">Response window (days)</label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  step="1"
                  value={responseWindow}
                  onChange={(e) => setResponseWindow(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Time you get to approve or reject a submitted delivery.
                </p>
              </div>

              <div>
                <label className="text-sm font-semibold">If the window expires</label>
                <select
                  value={timeoutAction}
                  onChange={(e) => setTimeoutAction(e.target.value as "auto_release" | "auto_appeal")}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="auto_release">Auto-release payment</option>
                  <option value="auto_appeal">Open an appeal</option>
                </select>
              </div>
            </div>

            {listingCost && (
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs">
                <div className="text-sm font-bold">
                  Listing cost: {listingCost.total.toFixed(2)} WORK
                </div>
                <div className="mt-1 text-muted-foreground">
                  {listingCost.isPremium
                    ? "Premium account — no listing fee, metered gas only."
                    : `Free-mode listing fee ${listingCost.fee.toFixed(2)} WORK`}{" "}
                  + gas {listingCost.gas.toFixed(2)} WORK. In-app balance{" "}
                  <span className="font-semibold text-foreground">{listingCost.balance.toFixed(2)} WORK</span>.
                </div>
              </div>
            )}

            <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted-foreground">
              Applications only open once you fund escrow — that is a contract requirement, not a UI
              convention. You can fund the job from its page right after publishing.
            </p>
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
