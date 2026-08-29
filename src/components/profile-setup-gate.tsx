import { FileUploadField } from "@/components/file-upload-field";
import { Image as ImageIcon } from "lucide-react";
import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  User, CheckCircle2, Award, Linkedin, Github, Globe, FileText,
  Briefcase, ShieldCheck, AlertTriangle, Loader2, ArrowRight, Upload, FileCheck, X
} from "lucide-react";
import { upsertProfile, type Profile, type Certification } from "@/lib/marketplace";
import { uploadToIpfs } from "@/lib/ipfs-gateway";

interface ProfileSetupGateProps {
  address: string;
  profile: Profile | null | undefined;
  children: React.ReactNode;
}

export function isProfileComplete(p: Profile | null | undefined): boolean {
  if (typeof window !== "undefined" && p?.address) {
    const localFlag = localStorage.getItem(`wc_profile_complete_${p.address.toLowerCase()}`);
    if (localFlag === "true") return true;
  }

  if (!p) return false;

  // If user has a configured display name, sovereign WNS domain, or basic profile info
  const hasName = Boolean(
    (p.display_name && p.display_name.trim().length >= 2) ||
    p.wns_domain
  );

  const hasInfo = Boolean(
    (Array.isArray(p.skills) && p.skills.length > 0) ||
    p.title?.trim() ||
    p.bio?.trim() ||
    p.role ||
    p.is_premium
  );

  return Boolean(hasName && hasInfo);
}

export function ProfileSetupGate({ address, profile, children }: ProfileSetupGateProps) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const complete = isProfileComplete(profile);

  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || "");
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url || "");
  const [role, setRole] = useState(profile?.role || "freelancer");
  const [title, setTitle] = useState(profile?.title || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [skills, setSkills] = useState((profile?.skills || []).join(", "));
  const [location, setLocation] = useState(profile?.location || "Remote / Global");
  const [hourlyRate, setHourlyRate] = useState(profile?.hourly_rate_usdc ? String(profile.hourly_rate_usdc) : "50");
  const [languages, setLanguages] = useState((profile?.languages || ["English"]).join(", "));
  const [yearsExp, setYearsExp] = useState(profile?.years_experience ? String(profile.years_experience) : "3");
  const [github, setGithub] = useState(profile?.github || "");
  const [website, setWebsite] = useState(profile?.website || "");
  const [linkedin, setLinkedin] = useState(profile?.linkedin || "");
  const [certName, setCertName] = useState(profile?.certifications?.[0]?.name || "");
  const [certIssuer, setCertIssuer] = useState(profile?.certifications?.[0]?.issuer || "");
  const [certUrl, setCertUrl] = useState(profile?.certifications?.[0]?.url || "");
  const [resumeUrl, setResumeUrl] = useState(profile?.resume_url || "");
  const [resumeFilename, setResumeFilename] = useState(profile?.resume_filename || "");
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      toast.error("Please select a valid PDF file");
      return;
    }
    setUploadingPdf(true);
    try {
      const res = await uploadToIpfs(file);
      setResumeUrl(res.url);
      setResumeFilename(res.filename);
      toast.success(`PDF Resume "${file.name}" uploaded to IPFS Gateway!`);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to upload PDF");
    } finally {
      setUploadingPdf(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const skillsArray = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (role !== "anonymous" && !displayName.trim()) {
        throw new Error(role === "client" ? "Please enter your organisation or company name" : "Please enter your display name or handle");
      }

      if (role === "freelancer") {
        if (skillsArray.length === 0) throw new Error("Please declare at least 1 core skill");
        if (!bio.trim() && !title.trim()) throw new Error("Please provide a professional title or short bio");
      } else if (role === "client") {
        if (!bio.trim()) throw new Error("Please provide a brief company description or hiring focus");
      }

      const certs: Certification[] = certName.trim()
        ? [{ name: certName.trim(), issuer: certIssuer.trim() || "Verified Authority", url: certUrl.trim() || undefined, year: String(new Date().getFullYear()) }]
        : [];

      return await upsertProfile({
        address,
        display_name: displayName.trim().slice(0, 80),
        avatar_url: avatarUrl.trim() || null,
        banner_url: bannerUrl.trim() || null,
        role,
        title: title.trim().slice(0, 120) || null,
        bio: bio.trim().slice(0, 2000),
        skills: skillsArray.slice(0, 30),
        location: location.trim() || "Remote / Global",
        hourly_rate_usdc: hourlyRate ? Number(hourlyRate) : null,
        languages: languages.split(",").map((l) => l.trim()).filter(Boolean),
        years_experience: yearsExp ? Number(yearsExp) : null,
        github: github.trim() || null,
        website: website.trim() || null,
        linkedin: linkedin.trim() || null,
        resume_url: resumeUrl.trim() || null,
        resume_filename: resumeFilename.trim() || null,
        certifications: certs,
      });
    },
    onSuccess: () => {
      if (typeof window !== "undefined" && address) {
        localStorage.setItem(`wc_profile_complete_${address.toLowerCase()}`, "true");
      }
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
      <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-card via-background to-amber-500/5 p-6 sm:p-10 shadow-xl space-y-8">
        
        {/* Header with AlertTriangle Icon */}
        <div className="space-y-2 border-b border-border pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-600">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>Action Required: Mandatory Profile Setup &amp; Skill Verification</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-foreground">
            Complete Your WorkChain Profile
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            To ensure authentic peer-to-peer matching, prevent low-effort spam, and protect protocol escrow, every participant must declare verified skills, professional links, and certification/resume proofs before accessing the workspace.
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

            {/* Profile Avatar & Banner Upload */}
            <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-2xl border border-border bg-muted/20">
              <div className="space-y-2">
                <label className="font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-primary" /> Profile Avatar
                </label>
                <FileUploadField
                  address={address}
                  kind="avatar"
                  accept="image/*"
                  preview="image"
                  value={avatarUrl}
                  onUploaded={({ url }) => setAvatarUrl(url)}
                  onClear={() => setAvatarUrl("")}
                  hint="Square image (PNG, JPG, WebP), up to 10MB."
                />
              </div>

              <div className="space-y-2">
                <label className="font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-primary" /> Profile Banner
                </label>
                <FileUploadField
                  address={address}
                  kind="banner"
                  accept="image/*"
                  preview="banner"
                  value={bannerUrl}
                  onUploaded={({ url }) => setBannerUrl(url)}
                  onClear={() => setBannerUrl("")}
                  hint="Header banner image, up to 10MB."
                />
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

          {/* 3. LinkedIn & PDF Resume / IPFS Proof */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" /> Step 3: LinkedIn, Certification Proofs &amp; PDF Resume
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

            {/* PDF Resume IPFS Upload Field */}
            <div className="p-4 rounded-2xl border border-border bg-muted/30 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-foreground flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-primary" /> PDF Resume (Pinned to IPFS)
                </label>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  Decentralized Gateway
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handlePdfUpload}
              />

              {resumeUrl ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-emerald-500/30 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <FileCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="font-semibold text-foreground truncate">{resumeFilename || "resume.pdf"}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">({resumeUrl.slice(0, 30)}...)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setResumeUrl(""); setResumeFilename(""); }}
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingPdf}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-border hover:border-primary rounded-xl p-4 text-center space-y-1.5 transition cursor-pointer bg-card/60"
                >
                  {uploadingPdf ? (
                    <div className="flex items-center justify-center gap-2 text-primary font-bold">
                      <Loader2 className="h-4 w-4 animate-spin" /> Uploading and Pinning to IPFS...
                    </div>
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-muted-foreground mx-auto" />
                      <div className="font-bold text-foreground">Click to upload your PDF Resume</div>
                      <div className="text-[10px] text-muted-foreground">PDF format up to 15MB • Stored on decentralized IPFS</div>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold uppercase tracking-wider text-muted-foreground">
                  Certification Name / Authority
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
                  Cert Proof Image / Verification URL
                </label>
                <input
                  value={certUrl}
                  onChange={(e) => setCertUrl(e.target.value)}
                  placeholder="https://cert-verifier.com/id or IPFS link"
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
