import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useSignMessage } from "wagmi";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, ShieldAlert, ShieldCheck, Loader2, Lock } from "lucide-react";
import { getMyAttestation, issueKycAttestation, revokeKycAttestation } from "@/lib/kyc.functions";
import { recalculateReputation } from "@/lib/reputation";
import { cn } from "@/lib/utils";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { getProfile } from "@/lib/marketplace";
import { getPreferredWnsLabel } from "@/lib/wns";

export const Route = createFileRoute("/dashboard/verification")({
  component: DashboardVerification,
  head: () => ({
    meta: [
      { title: "Identity verification — WORK CHAIN" },
      {
        name: "description",
        content:
          "Hold a revocable KYC attestation bound to your wallet so clients and freelancers can verify who they contract with.",
      },
      { property: "og:title", content: "Identity verification — WORK CHAIN" },
      {
        property: "og:description",
        content: "Issue a wallet-bound KYC attestation before you bid or hire on WORK CHAIN.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const PROVIDERS = [
  { id: "sumsub", label: "Sumsub" },
  { id: "persona", label: "Persona" },
  { id: "synaps", label: "Synaps" },
  { id: "workchain-mock", label: "WorkChain sandbox" },
];

function DashboardVerification() {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const { signMessageAsync } = useSignMessage();
  const issue = useServerFn(issueKycAttestation);
  const revoke = useServerFn(revokeKycAttestation);

  const [provider, setProvider] = useState(PROVIDERS[0]!.id);
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("");
  const [documentRef, setDocumentRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: attestation, isLoading } = useQuery({
    queryKey: ["kyc-attestation", address],
    queryFn: () => getMyAttestation({ data: { address: address! } }),
    enabled: !!address,
  });

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const hasDomain = !!(profile?.display_name?.endsWith(".work") || getPreferredWnsLabel());
  const kycStakingUnlocked = stakingStatus?.perks?.canAccessKyc ?? false;
  const kycDone = attestation?.status === "active";
  const isHumanityVerified = hasDomain && kycStakingUnlocked && kycDone;

  async function signAuth() {
    const message = `WORK CHAIN identity verification\naddress=${address}\nts=${Date.now()}`;
    const signature = await signMessageAsync({ message });
    return { address: address!, message, signature };
  }

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;
    setBusy(true);
    setError(null);
    try {
      const auth = await signAuth();
      await issue({ data: { auth, provider, fullName, country, documentRef } });
      setFullName("");
      setCountry("");
      setDocumentRef("");
      await recalculateReputation(address).catch(() => undefined);
      qc.invalidateQueries({ queryKey: ["kyc-attestation", address] });
      qc.invalidateQueries({ queryKey: ["profile", address] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke() {
    if (!address) return;
    setBusy(true);
    setError(null);
    try {
      const auth = await signAuth();
      await revoke({ data: { auth } });
      await recalculateReputation(address).catch(() => undefined);
      qc.invalidateQueries({ queryKey: ["kyc-attestation", address] });
      qc.invalidateQueries({ queryKey: ["profile", address] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke attestation");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Humanity Check & Verification</h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Pass the 3-step Humanity Check to achieve Verified status: own a .work domain, stake WORK tokens to unlock KYC, and complete your wallet-bound identity attestation.
          </p>
        </div>
        {isHumanityVerified && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-4 py-1.5 text-xs font-black uppercase text-emerald-500">
            <ShieldCheck className="h-4 w-4" /> Humanity Verified
          </span>
        )}
      </div>

      {/* 3-Step Humanity Check Progress Tracker */}
      {isConnected && (
        <div className="mt-6 grid sm:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className={`p-4 rounded-2xl border ${hasDomain ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-card"}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Step 1: Identity</span>
              {hasDomain ? (
                <span className="text-xs font-bold text-emerald-500">✓ Completed</span>
              ) : (
                <span className="text-xs font-bold text-amber-500">Pending</span>
              )}
            </div>
            <div className="mt-2 font-bold text-sm">Own a .work Domain</div>
            <p className="mt-1 text-xs text-muted-foreground">Register or assign your sovereign WNS .work domain name.</p>
            {!hasDomain && (
              <Link to="/dashboard/names" className="mt-3 inline-block text-xs font-bold text-primary hover:underline">
                Register .work Name →
              </Link>
            )}
          </div>

          {/* Step 2 */}
          <div className={`p-4 rounded-2xl border ${kycStakingUnlocked ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-card"}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Step 2: Staking</span>
              {kycStakingUnlocked ? (
                <span className="text-xs font-bold text-emerald-500">✓ Unlocked</span>
              ) : (
                <span className="text-xs font-bold text-amber-500">Pending</span>
              )}
            </div>
            <div className="mt-2 font-bold text-sm">Stake WORK to Unlock KYC</div>
            <p className="mt-1 text-xs text-muted-foreground">Hold/Stake at least {stakingStatus?.thresholds?.stake_kyc_threshold ?? 100} WORK on WorkChain L2.</p>
            {!kycStakingUnlocked && (
              <Link to="/dashboard/staking" className="mt-3 inline-block text-xs font-bold text-primary hover:underline">
                Stake WORK Tokens →
              </Link>
            )}
          </div>

          {/* Step 3 */}
          <div className={`p-4 rounded-2xl border ${kycDone ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-card"}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Step 3: Verification</span>
              {kycDone ? (
                <span className="text-xs font-bold text-emerald-500">✓ Verified</span>
              ) : (
                <span className="text-xs font-bold text-amber-500">Pending</span>
              )}
            </div>
            <div className="mt-2 font-bold text-sm">KYC Identity Attestation</div>
            <p className="mt-1 text-xs text-muted-foreground">Sign and issue your wallet-bound cryptographic attestation below.</p>
          </div>
        </div>
      )}

      {!isConnected && (
        <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Connect your wallet to manage verification.
        </div>
      )}

      {isConnected && (
        <div className="mt-8 grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-bold text-lg">
              {verified ? "Re-issue attestation" : "Request an attestation"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your document reference is hashed with a nonce before it is stored. WORK CHAIN never keeps the raw
              document details.
            </p>

            <form onSubmit={handleIssue} className="mt-6 space-y-4">
              <Field label="Provider">
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Full legal name">
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={120}
                  required
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  placeholder="As printed on your ID"
                />
              </Field>
              <Field label="Country of residence">
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  maxLength={60}
                  required
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Nigeria"
                />
              </Field>
              <Field label="Document reference">
                <input
                  value={documentRef}
                  onChange={(e) => setDocumentRef(e.target.value)}
                  maxLength={80}
                  required
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono"
                  placeholder="Passport or national ID number"
                />
              </Field>

              {error && <div className="text-sm text-destructive">{error}</div>}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-bold text-background transition hover:-translate-y-px hover:shadow-md disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                Sign &amp; verify
              </button>
              <p className="text-xs text-muted-foreground">
                You will be asked to sign a message. Signing proves wallet ownership and costs no gas.
              </p>
            </form>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Current status</div>
            <div className="mt-3 flex items-center gap-2">
              {isLoading ? (
                <span className="text-sm text-muted-foreground">Checking…</span>
              ) : verified ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-xs font-bold uppercase text-background">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified
                </span>
              ) : attestation ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-bold uppercase">
                  <ShieldAlert className="h-3.5 w-3.5" /> Revoked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-bold uppercase text-muted-foreground">
                  <ShieldAlert className="h-3.5 w-3.5" /> Unverified
                </span>
              )}
            </div>

            {attestation && (
              <dl className="mt-5 space-y-3 text-sm">
                <Row label="Provider" value={attestation.provider} />
                <Row label="Issued" value={new Date(attestation.verified_at).toLocaleString()} />
                {attestation.revoked_at && (
                  <Row label="Revoked" value={new Date(attestation.revoked_at).toLocaleString()} />
                )}
                <div>
                  <dt className="text-xs text-muted-foreground">Attestation hash</dt>
                  <dd className="mt-1 break-all font-mono text-xs">{attestation.attestation_hash}</dd>
                </div>
              </dl>
            )}

            {verified && (
              <button
                onClick={handleRevoke}
                disabled={busy}
                className="mt-5 w-full rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
              >
                Revoke attestation
              </button>
            )}

            <div className="mt-6 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              <BadgeCheck className="mb-1.5 h-4 w-4" />
              Verification adds up to 100 points to your 0–1000 reputation score and shows a verified badge on your
              public profile.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold capitalize">{value}</dd>
    </div>
  );
}
