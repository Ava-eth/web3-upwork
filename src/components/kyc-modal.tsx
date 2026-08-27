import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck, CheckCircle2, Lock, X, UserCheck, AtSign, Coins, Clock, AlertCircle,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { getProfile } from "@/lib/marketplace";
import { getMyAttestation } from "@/lib/kyc.functions";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";

interface KycModalProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
}

export function KycModal({ isOpen, onClose, address }: KycModalProps) {
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address),
    enabled: !!address && isOpen,
  });

  const { data: attestation } = useQuery({
    queryKey: ["kyc-attestation", address],
    queryFn: () => getMyAttestation({ data: { address } }),
    enabled: !!address && isOpen,
  });

  const wnsLabel = getPreferredWnsLabel();
  const domainName = wnsLabel ? fullName(wnsLabel) : profile?.wns_domain || null;
  const staked = profile?.work_staked ?? 0;
  const status: string = attestation?.status ?? "none";
  const kycVerified = status === "active" || Boolean(profile?.kyc_verified_at);

  const hasDomain = Boolean(domainName);
  const hasStaking = staked >= 100;
  const isAllReady = hasDomain && hasStaking;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="space-y-1.5 border-b border-border pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Human-reviewed verification</span>
          </div>
          <h2 className="font-display font-black text-2xl tracking-tight text-foreground">
            Verified badge &amp; KYC attestation
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The Verified Freelancer / Verified Organisation badge is issued by the WorkChain review
            team once all three requirements are met. Verification is never self-issued.
          </p>
        </div>

        <div className="space-y-3.5">
          {/* Step 1 */}
          <div className={`p-4 rounded-2xl border transition ${hasDomain ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-muted/40"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${hasDomain ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                  <AtSign className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <span>1. Own a .work name</span>
                    {hasDomain && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hasDomain ? `Active name: ${domainName}` : "Required for on-chain identity and reverse lookup."}
                  </p>
                </div>
              </div>
              {!hasDomain && (
                <Link
                  to="/dashboard/names"
                  onClick={onClose}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition"
                >
                  Mint .work
                </Link>
              )}
            </div>
          </div>

          {/* Step 2 */}
          <div className={`p-4 rounded-2xl border transition ${hasStaking ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-muted/40"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${hasStaking ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                  <Coins className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <span>2. Stake ≥ 100 WORK</span>
                    {hasStaking && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hasStaking
                      ? `Currently staked: ${staked.toLocaleString()} WORK`
                      : `Staked: ${staked.toLocaleString()} WORK — 100 WORK unlocks the verification desk.`}
                  </p>
                </div>
              </div>
              {!hasStaking && (
                <Link
                  to="/dashboard/staking"
                  onClick={onClose}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition"
                >
                  Stake WORK
                </Link>
              )}
            </div>
          </div>

          {/* Step 3 */}
          <div className={`p-4 rounded-2xl border transition ${kycVerified ? "border-emerald-500/40 bg-emerald-500/5" : isAllReady ? "border-primary/40 bg-primary/5" : "border-border bg-muted/30 opacity-70"}`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl shrink-0 ${kycVerified ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                {status === "pending_review" ? <Clock className="h-4 w-4" /> : status === "rejected" ? <AlertCircle className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-2">
                  <span>3. Human identity review</span>
                  {kycVerified && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                </div>
                <p className="text-xs text-muted-foreground">
                  {kycVerified
                    ? "Attestation active and anchored to your wallet."
                    : status === "pending_review"
                      ? "Documents submitted — a reviewer is checking them now."
                      : status === "rejected"
                        ? attestation?.rejection_reason || "Previous submission was rejected. You can resubmit."
                        : "Submit ID and a live selfie for review. Flat $1.00 (500 WORK) fee."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action */}
        {kycVerified ? (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-center font-bold text-xs flex items-center justify-center gap-2">
            <ShieldCheck className="h-4 w-4" /> You are verified on WorkChain
          </div>
        ) : isAllReady ? (
          <Link
            to="/dashboard/verification"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground py-3.5 px-6 font-bold text-sm shadow-md hover:opacity-95 transition"
          >
            <ShieldCheck className="h-4 w-4" />
            {status === "pending_review" ? "View review status" : status === "rejected" ? "Resubmit documents" : "Start verification"}
          </Link>
        ) : (
          <div className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-muted text-muted-foreground py-3.5 px-6 font-bold text-sm">
            <Lock className="h-4 w-4" /> Complete steps 1 and 2 first
          </div>
        )}
      </div>
    </div>
  );
}
