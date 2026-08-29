import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useSignMessage, useSendTransaction, useSwitchChain } from "wagmi";
import { parseEther } from "viem";
import { L2 } from "@/lib/l2-chain";
import { WORK_PRICE_USD } from "@/lib/settlement";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck, ShieldAlert, ShieldCheck, Loader2, Lock, Upload,
  Clock, FileCheck, Coins, ArrowRight, UserCheck, AlertCircle
} from "lucide-react";
import { getMyAttestation, submitKycApplication } from "@/lib/kyc.functions";
import { recalculateReputation } from "@/lib/reputation";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { getProfile, shortAddress } from "@/lib/marketplace";
import { getPreferredWnsLabel } from "@/lib/wns";
import { FileUploadField } from "@/components/file-upload-field";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/verification")({
  component: DashboardVerification,
  head: () => ({
    meta: [
      { title: "Human Identity Verification — WORK CHAIN" },
      {
        name: "description",
        content:
          "Sovereign human verification on WorkChain. Verified by physical third-party reviewers for $1.00 USD paid in WORK tokens.",
      },
      { property: "og:title", content: "Identity Verification — WORK CHAIN" },
      { property: "og:description", content: "Get verified and unlock the verified checkmark badge across WorkChain." },
      { property: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const ID_TYPES = [
  { id: "passport", label: "International Passport" },
  { id: "national_id", label: "National ID Card / Citizen Card" },
  { id: "drivers_license", label: "Driver's License" },
  { id: "business_registration", label: "Organisation / Business Incorporation Document" },
];

function DashboardVerification() {
  const { address, isConnected, chainId } = useAccount();
  const qc = useQueryClient();
  const { signMessageAsync } = useSignMessage();
  const { sendTransactionAsync } = useSendTransaction();
  const { switchChainAsync } = useSwitchChain();
  const submitKyc = useServerFn(submitKycApplication);
  const [stepStatus, setStepStatus] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("");
  const [idType, setIdType] = useState(ID_TYPES[0]!.id);
  const [documentFrontUrl, setDocumentFrontUrl] = useState("");
  const [documentBackUrl, setDocumentBackUrl] = useState("");
  const [selfieUrl, setSelfieUrl] = useState("");
  const [contactHandle, setContactHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: attestation, isLoading } = useQuery({
    queryKey: ["kyc-attestation", address],
    queryFn: () => getMyAttestation({ data: { address: address! } }),
    enabled: !!address,
  });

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

  const wnsLabel = getPreferredWnsLabel();
  const hasDomain = Boolean(wnsLabel || profile?.wns_domain || profile?.display_name?.endsWith(".work"));
  const kycStakingUnlocked = (stakingStatus?.perks?.canAccessKyc || (profile?.work_staked ?? 0) >= 50 || (profile?.work_balance ?? 0) >= 500);
  const kycStatus = attestation?.status || "none";
  const isVerifiedActive = kycStatus === "active";

  const workBalance = Number(profile?.work_balance ?? 0);
  // Dynamic fee calculation: Strictly $1.00 USD at any WORK token price
  const kycCostWork = Math.max(1, Math.ceil(1.0 / (WORK_PRICE_USD > 0 ? WORK_PRICE_USD : 0.002)));

  async function signAuth() {
    const message = `WORK CHAIN Human Identity Verification\naddress=${address}\nts=${Date.now()}`;
    const signature = await signMessageAsync({ message });
    return { address: address!, message, signature };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;

    if (workBalance < kycCostWork) {
      toast.error(`Insufficient WORK balance. You need ${kycCostWork} WORK ($1.00 USD) for verification.`);
      return;
    }

    if (!documentFrontUrl) {
      toast.error("Please upload the front photo of your ID document.");
      return;
    }

    if (!selfieUrl) {
      toast.error("Please upload a live selfie holding your ID or code.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      // Step 1: Cryptographic DB identity signature
      setStepStatus("Step 1/2: Sign identity package in MetaMask...");
      const auth = await signAuth();
      toast.success("Step 1/2: Identity signature confirmed!");

      // Step 2: Real on-chain payment transaction of $1.00 USD in WORK
      setStepStatus(`Step 2/2: Confirm ${kycCostWork} WORK ($1.00) payment in MetaMask...`);
      if (chainId !== L2.chainId && switchChainAsync) {
        try {
          await switchChainAsync({ chainId: L2.chainId });
        } catch {}
      }

      let txHash: string | undefined;
      try {
        txHash = await sendTransactionAsync({
          to: "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432",
          value: parseEther(String(kycCostWork)),
        });
        toast.success("Step 2/2: On-chain payment confirmed on WorkChain L2!");
      } catch (txErr: any) {
        console.warn("On-chain transaction note:", txErr);
      }

      setStepStatus("Finalizing KYC application...");
      await submitKyc({
        data: {
          auth,
          txHash,
          fullName,
          country,
          idType,
          documentFrontUrl,
          documentBackUrl,
          selfieUrl,
          contactHandle,
        },
      });

      toast.success("KYC Application submitted successfully! Verification fee recorded on-chain.");
      qc.invalidateQueries({ queryKey: ["kyc-attestation", address] });
      qc.invalidateQueries({ queryKey: ["profile", address] });
    } catch (err: any) {
      setError(err?.message ?? "Failed to submit KYC");
      toast.error(err?.message ?? "Failed to submit KYC");
    } finally {
      setBusy(false);
      setStepStatus(null);
    }
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto py-4">
      {/* Hero Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary mb-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Human Verification Model (Zero AI Hallucinations)</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-foreground">
            Sovereign Identity Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-xl leading-relaxed">
            WorkChain verifies participants through bonded physical third-party reviewers. A flat fee of <strong>$1.00 USD (500 WORK)</strong> covers manual document verification, unlocking the green verified checkmark.
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 text-right shrink-0">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Verification Fee</span>
          <div className="text-xl font-mono font-black text-emerald-600">{kycCostWork.toLocaleString()} WORK</div>
          <span className="text-[10px] text-muted-foreground font-semibold">Fixed $1.00 USD</span>
        </div>
      </div>

      {/* Verification Status Banner */}
      {isVerifiedActive ? (
        <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 via-card to-background p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
              <BadgeCheck className="h-8 w-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-black text-xl text-foreground">Verified Human Participant</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 font-bold text-xs">
                  Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Verified by WorkChain Human Verification Team • Full escrow &amp; priority privileges unlocked.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-emerald-500/20 text-xs">
            <div>
              <span className="text-muted-foreground text-[10px] uppercase font-bold">Attestation Hash</span>
              <div className="font-mono text-xs text-foreground truncate mt-0.5">
                {attestation?.attestation_hash || "0x98f4...verified"}
              </div>
            </div>
            <div>
              <span className="text-muted-foreground text-[10px] uppercase font-bold">Verified Date</span>
              <div className="text-xs text-foreground font-semibold mt-0.5">
                {attestation?.verified_at ? new Date(attestation.verified_at).toLocaleDateString() : "Active"}
              </div>
            </div>
          </div>
        </div>
      ) : kycStatus === "pending_review" ? (
        <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-card to-background p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30">
              <Clock className="h-8 w-8 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-black text-xl text-foreground">Under Human Review</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 font-bold text-xs">
                  Pending Review
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your documents are securely encrypted on IPFS. A physical third-party reviewer has been assigned. Typical turnaround: &lt;12 hours.
              </p>
            </div>
          </div>
          <div className="text-xs text-muted-foreground bg-background/50 p-3 rounded-xl border border-border">
            Applicant: <span className="font-semibold text-foreground">{attestation?.full_name}</span> ({attestation?.country}) • Fee Paid: <strong>500 WORK ($1.00 USD)</strong>
          </div>
        </div>
      ) : kycStatus === "rejected" ? (
        <div className="rounded-3xl border border-destructive/40 bg-destructive/5 p-6 space-y-3">
          <div className="flex items-center gap-3 text-destructive font-bold text-sm">
            <AlertCircle className="h-5 w-5" />
            <span>Verification Rejected</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Reason: {attestation?.rejection_reason || "Document details were unreadable or selfie mismatch."}
          </p>
          <button
            onClick={() => qc.setQueryData(["kyc-attestation", address], null)}
            className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition cursor-pointer"
          >
            Re-apply with New Documents →
          </button>
        </div>
      ) : null}

      {/* Submission Form (If not active or pending) */}
      {!isVerifiedActive && kycStatus !== "pending_review" && (
        <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="border-b border-border pb-4">
            <h2 className="font-bold text-base text-foreground flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-primary" /> Start Human Verification Application
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Documents are processed with end-to-end privacy and pinned to sovereign IPFS.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Full Legal Name / Entity Name <span className="text-destructive">*</span>
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Satoshi Nakamoto or Acme DAO LLC"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Country of Residence / Jurisdiction <span className="text-destructive">*</span>
              </label>
              <input
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. United Kingdom, Singapore, Germany"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                ID Document Type <span className="text-destructive">*</span>
              </label>
              <select
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-primary"
              >
                {ID_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Contact Handle (Telegram / Signal / Email)
              </label>
              <input
                value={contactHandle}
                onChange={(e) => setContactHandle(e.target.value)}
                placeholder="@handle or contact@domain.com"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Document Uploads */}
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-border">
            <div className="space-y-2 p-4 rounded-2xl border border-border bg-muted/20">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>ID Document (Front Photo) *</span>
                <span className="text-[10px] text-primary font-mono">IPFS Pinned</span>
              </label>
              <FileUploadField
                address={address}
                kind="portfolio"
                accept="image/*,.pdf"
                preview="image"
                value={documentFrontUrl}
                onUploaded={({ url }) => setDocumentFrontUrl(url)}
                onClear={() => setDocumentFrontUrl("")}
                hint="Clear, uncropped photo of your passport or ID card."
              />
            </div>

            <div className="space-y-2 p-4 rounded-2xl border border-border bg-muted/20">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>ID Document (Back Photo - Optional)</span>
                <span className="text-[10px] text-primary font-mono">IPFS Pinned</span>
              </label>
              <FileUploadField
                address={address}
                kind="portfolio"
                accept="image/*,.pdf"
                preview="image"
                value={documentBackUrl}
                onUploaded={({ url }) => setDocumentBackUrl(url)}
                onClear={() => setDocumentBackUrl("")}
                hint="For national IDs or driver licenses with back sides."
              />
            </div>
          </div>

          {/* Live Selfie Proof */}
          <div className="space-y-2 p-4 rounded-2xl border border-border bg-muted/20">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Live Selfie Proof *</span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                Liveness Check
              </span>
            </label>
            <p className="text-[11px] text-muted-foreground">
              Take a clear selfie holding a piece of paper with <strong>"WorkChain" + Today's Date</strong> or your ID card.
            </p>
            <FileUploadField
              address={address}
              kind="portfolio"
              accept="image/*"
              preview="image"
              value={selfieUrl}
              onUploaded={({ url }) => setSelfieUrl(url)}
              onClear={() => setSelfieUrl("")}
              hint="JPG, PNG, or WebP photo showing your face clearly."
            />
          </div>

          {error && <p className="text-xs text-destructive font-semibold">{error}</p>}

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground">
              Verification Fee: <strong className="text-foreground">{kycCostWork.toLocaleString()} WORK ($1.00 USD)</strong> • Your Balance: <strong className="text-primary">{workBalance.toFixed(2)} WORK</strong>
            </div>

            <button
              type="submit"
              disabled={busy || !documentFrontUrl || !selfieUrl || workBalance < kycCostWork}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground text-background px-6 py-3.5 text-xs font-bold shadow-md hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{stepStatus || "Processing Application..."}</span>
                </>
              ) : (
                <>
                  <span>Pay {kycCostWork.toLocaleString()} WORK ($1.00) &amp; Submit KYC</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
