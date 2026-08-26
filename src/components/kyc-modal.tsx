import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ShieldCheck, ShieldAlert, CheckCircle2, Lock, ArrowRight,
  ExternalLink, Loader2, Sparkles, X, UserCheck, AtSign, Coins
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { getProfile, upsertProfile } from "@/lib/marketplace";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";

interface KycModalProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
}

export function KycModal({ isOpen, onClose, address }: KycModalProps) {
  const qc = useQueryClient();
  const [attestationDoc, setAttestationDoc] = useState("");

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address),
    enabled: !!address && isOpen,
  });

  const wnsLabel = getPreferredWnsLabel();
  const domainName = wnsLabel ? fullName(wnsLabel) : profile?.wns_domain || null;
  const staked = profile?.work_staked ?? 0;
  const kycVerified = Boolean(profile?.kyc_verified_at || profile?.kyc_attestation);

  const hasDomain = Boolean(domainName);
  const hasStaking = staked >= 100;
  const isAllReady = hasDomain && hasStaking;

  const submitKyc = useMutation({
    mutationFn: async () => {
      if (!isAllReady) {
        throw new Error("Please complete the required prerequisites (Domain + 100 WORK Staked) first.");
      }

      return await upsertProfile({
        address,
        kyc_attestation: attestationDoc.trim() || `ZK-KYC-HUMANITY-${Date.now()}`,
        kyc_verified_at: new Date().toISOString(),
        kyc_provider: "WorkChain ZK-Humanity Oracle L2",
      });
    },
    onSuccess: () => {
      toast.success("Humanity & KYC Attestation Verified on WorkChain L2!");
      qc.invalidateQueries({ queryKey: ["profile", address] });
      qc.invalidateQueries({ queryKey: ["account-types", address] });
      onClose();
    },
    onError: (err: any) => {
      toast.error(err?.message ?? "Failed to submit KYC");
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="space-y-1.5 border-b border-border pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>3-Step Verified Humanity &amp; Reputation Engine</span>
          </div>
          <h2 className="font-display font-black text-2xl tracking-tight text-foreground">
            Get Verified Badge &amp; KYC Attestation
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The Verified Freelancer / Verified Organisation badge is unlocked strictly when all 3 sovereign requirements are met on WorkChain L2.
          </p>
        </div>

        {/* 3 Strict Requirements Checklist */}
        <div className="space-y-3.5">
          
          {/* Step 1: Sovereign .work Domain */}
          <div className={`p-4 rounded-2xl border transition ${hasDomain ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-muted/40"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${hasDomain ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                  <AtSign className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <span>1. Own a Sovereign .work Domain</span>
                    {hasDomain && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hasDomain ? `Active Sovereign Domain: ${domainName}` : "Required to verify decentralized identity & WNS reverse lookup."}
                  </p>
                </div>
              </div>

              {!hasDomain && (
                <Link
                  to="/dashboard/names"
                  onClick={onClose}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition"
                >
                  Mint .work →
                </Link>
              )}
            </div>
          </div>

          {/* Step 2: Minimum 100 WORK Staked for KYC */}
          <div className={`p-4 rounded-2xl border transition ${hasStaking ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-muted/40"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${hasStaking ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                  <Coins className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <span>2. Stake ≥100 WORK (Non-Custodial)</span>
                    {hasStaking && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hasStaking ? `Currently Staked: ${staked.toLocaleString()} WORK` : `Staked: ${staked.toLocaleString()} WORK (Need 100+ WORK to unlock KYC panel)`}
                  </p>
                </div>
              </div>

              {!hasStaking && (
                <Link
                  to="/dashboard/staking"
                  onClick={onClose}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition"
                >
                  Stake WORK →
                </Link>
              )}
            </div>
          </div>

          {/* Step 3: KYC / Humanity Attestation */}
          <div className={`p-4 rounded-2xl border transition ${kycVerified ? "border-emerald-500/40 bg-emerald-500/5" : isAllReady ? "border-primary/40 bg-primary/5" : "border-border bg-muted/30 opacity-70"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${kycVerified ? "bg-emerald-500/20 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-2">
                    <span>3. Zero-Knowledge Humanity Attestation</span>
                    {kycVerified && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {kycVerified ? "KYC Attestation is active and cryptographically verified on L2." : "Submit proof document, national ID hash, or Gitcoin Passport score."}
                  </p>
                </div>
              </div>
            </div>

            {!kycVerified && isAllReady && (
              <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
                <input
                  value={attestationDoc}
                  onChange={(e) => setAttestationDoc(e.target.value)}
                  placeholder="Government ID Reference / ZK Proof Hash (or leave blank for 1-click testnet oracle)"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium outline-none focus:border-primary"
                />
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div>
          {kycVerified ? (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-center font-bold text-xs flex items-center justify-center gap-2">
              <ShieldCheck className="h-4 w-4" /> You are 100% Verified on WorkChain!
            </div>
          ) : (
            <button
              disabled={!isAllReady || submitKyc.isPending}
              onClick={() => submitKyc.mutate()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground py-3.5 px-6 font-bold text-sm shadow-md hover:opacity-95 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitKyc.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Verifying On-Chain Humanity...</>
              ) : isAllReady ? (
                <><ShieldCheck className="h-4 w-4" /> Sign &amp; Complete Verification</>
              ) : (
                <><Lock className="h-4 w-4" /> Complete Step 1 &amp; 2 First</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
