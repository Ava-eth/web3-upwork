import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  User, CheckCircle2, Award, Linkedin, Github, Globe, FileText,
  Briefcase, ShieldCheck, Sparkles, Loader2, ArrowRight
} from "lucide-react";
import { upsertProfile, type Profile, type Certification } from "@/lib/marketplace";

interface ProfileSetupGateProps {
  address: string;
  profile: Profile | null | undefined;
  children: React.ReactNode;
}

export function isProfileComplete(p: Profile | null | undefined): boolean {
  if (!p) return false;
  const hasName = Boolean(p.display_name && p.display_name.trim().length >= 2);
  const hasSkills = Boolean(Array.isArray(p.skills) && p.skills.length > 0);
  const hasProof = Boolean(p.github?.trim() || p.website?.trim());
  const hasLinkedin = Boolean(p.linkedin && p.linkedin.trim().length > 5);
  const hasBioOrTitle = Boolean((p.bio && p.bio.trim().length > 10) || (p.title && p.title.trim().length > 2));
  const hasCert = Boolean(
    (Array.isArray(p.certifications) && p.certifications.length > 0) ||
    p.resume_url?.trim()
  );

  return Boolean(hasName && hasSkills && hasProof && hasLinkedin && hasBioOrTitle && hasCert);
}

export function ProfileSetupGate({ address, profile, children }: ProfileSetupGateProps) {
  const qc = useQueryClient();
  const complete = isProfileComplete(profile);

  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [role, setRole] = useState(profile?.role || "freelancer");
  const [title, setTitle] = useState(profile?.title || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [skills, setSkills] = useState((profile?.skills || []).join(", "));
  const [github, setGithub] = useState(profile?.github || "");
  const [website, setWebsite] = useState(profile?.website || "");
  const [linkedin, setLinkedin] = useState(profile?.linkedin || "");
  const [certName, setCertName] = useState(profile?.certifications?.[0]?.name || "");
  const [certIssuer, setCertIssuer] = useState(profile?.certifications?.[0]?.issuer || "");
  const [certUrl, setCertUrl] = useState(profile?.certifications?.[0]?.url || "");
  const [resumeUrl, setResumeUrl] = useState(profile?.resume_url || "");

  const save = useMutation({
    mutationFn: async () => {
      const skillsArray = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (!displayName.trim()) throw new Error("Please enter your display name or handle");
      if (skillsArray.length === 0) throw new Error("Please declare at least 1 core skill");
      if (!github.trim() && !website.trim()) throw new Error("Please provide a skill proof link (GitHub or Portfolio Website)");
      if (!linkedin.trim()) throw new Error("Please provide your LinkedIn profile URL for human matching");
      if (!bio.trim() && !title.trim()) throw new Error("Please provide a professional title or short bio");
      if (!certName.trim() && !certUrl.trim() && !resumeUrl.trim()) {
        throw new Error("Please provide at least one certification proof or verification link");
      }

      const certs: Certification[] = certName.trim()
        ? [{ name: certName.trim(), issuer: certIssuer.trim() || "Verified Authority", url: certUrl.trim() || undefined, year: new Date().getFullYear() }]
        : [];

      return await upsertProfile({
        address,
        display_name: displayName.trim().slice(0, 80),
        role,
        title: title.trim().slice(0, 120) || null,
        bio: bio.trim().slice(0, 2000),
        skills: skillsArray.slice(0, 30),
        github: github.trim() || null,
        website: website.trim() || null,
        linkedin: linkedin.trim() || null,
        resume_url: resumeUrl.trim() || null,
        certifications: certs,
      });
    },
    onSuccess: () => {
      toast.success("Profile setup complete! Welcome to your WorkChain Workspace.");
      qc.invalidateQueries({ queryKey: ["profile", address] });
      qc.invalidateQueries({ queryKey: ["account-types", address] });
    },
    onError: (err: any) => {
      toast.error(err?.message ?? "Failed to save profile setup");
    },
  });

  if (complete) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-background to-primary/5 p-6 sm:p-10 shadow-xl space-y-8">
        
        {/* Header */}
        <div className="space-y-2 border-b border-border pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mandatory Profile Setup &amp; Skill Verification</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-foreground">
            Complete Your WorkChain Profile
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            To ensure authentic peer-to-peer matching, prevent low-effort spam, and protect protocol escrow, every participant must declare verified skills, professional links, and certification proofs before accessing the workspace.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
          className="space-y-6 text-xs"
        >
          {/* 1. Basic Identity */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> Step 1: Basic Identity &amp; Role
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Display Name / Sovereign Handle <span className="text-destructive">*</span>
                </label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Alice Nakamoto or alice.work"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Account Type / Primary Role <span className="text-destructive">*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                >
                  <option value="freelancer">Freelancer (Work &amp; Earn)</option>
                  <option value="client">Client / Organisation (Hire &amp; Post)</option>
                  <option value="anonymous">Anonymous (Privacy-Preserving)</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Professional Title <span className="text-destructive">*</span>
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full-Stack Web3 Engineer / Smart Contract Auditor"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Summary / Bio Overview <span className="text-destructive">*</span>
                </label>
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Briefly describe your focus, track record, or mission..."
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* 2. Declared Skills & Proof */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" /> Step 2: Declared Skills &amp; Portfolio Proof
            </h3>

            <div className="space-y-1.5">
              <label className="font-bold uppercase tracking-wider text-muted-foreground">
                Declared Skills (Comma separated) <span className="text-destructive">*</span>
              </label>
              <input
                required
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Solidity, Rust, React, TypeScript, DeFi Architecture, UI/UX"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
              />
              <p className="text-[10px] text-muted-foreground">These skills directly feed into our matching algorithms.</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Github className="h-3 w-3" /> GitHub URL (Skill Proof) <span className="text-destructive">*</span>
                </label>
                <input
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Globe className="h-3 w-3" /> Portfolio or Live Project URL
                </label>
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://yourportfolio.com or app link"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* 3. LinkedIn & Certification Proofs */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" /> Step 3: LinkedIn &amp; Certification Proofs
            </h3>

            <div className="space-y-1.5">
              <label className="font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Linkedin className="h-3 w-3 text-blue-500" /> LinkedIn Profile URL <span className="text-destructive">*</span>
              </label>
              <input
                required
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Certification Name <span className="text-destructive">*</span>
                </label>
                <input
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  placeholder="e.g. Certified Ethereum Developer"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Cert Proof Image / Verification URL <span className="text-destructive">*</span>
                </label>
                <input
                  value={certUrl}
                  onChange={(e) => setCertUrl(e.target.value)}
                  placeholder="https://cert-verifier.com/id or IPFS image link"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={save.isPending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground py-3.5 px-6 font-bold text-sm shadow-md hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
          >
            {save.isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Verifying &amp; Saving Profile...</>
            ) : (
              <><ShieldCheck className="h-4 w-4" /> Complete Setup &amp; Unlock Dashboard <ArrowRight className="h-4 w-4" /></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
