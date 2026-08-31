import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { getProfile, upsertProfile, type Certification } from "@/lib/marketplace";
import { FileUploadField } from "@/components/file-upload-field";
import { CertificationsEditor } from "@/components/certifications-editor";
import { WnsIdentitySelector } from "@/components/wns-identity-selector";
import { SkillsSelector } from "@/components/skills-selector";

export const Route = createFileRoute("/dashboard/profile")({
  head: () => ({
    meta: [
      { title: "Edit profile — WORK CHAIN" },
      { name: "description", content: "Update your identity, skills, certifications and portfolio." },
      { property: "og:title", content: "Edit profile — WORK CHAIN" },
      { property: "og:description", content: "Update your identity, skills, certifications and portfolio." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardProfile,
});

function DashboardProfile() {
  const { address } = useAccount();
  const qc = useQueryClient();
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const [f, setF] = useState({
    display_name: "", title: "", tagline: "", bio: "", role: "freelancer",
    hourly_rate_usdc: "", availability: "available", location: "", timezone: "",
    languages: "", website: "", twitter: "", github: "", linkedin: "",
    years_experience: "", avatar_url: "", banner_url: "",
    email: "", phone: "", resume_url: "", resume_filename: "", intro_video_url: "",
  });
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [certs, setCerts] = useState<Certification[]>([]);

  useEffect(() => {
    if (!profile) return;
    setF({
      display_name: profile.display_name ?? "",
      title: profile.title ?? "",
      tagline: profile.tagline ?? "",
      bio: profile.bio ?? "",
      role: profile.role ?? "freelancer",
      hourly_rate_usdc: profile.hourly_rate_usdc?.toString() ?? "",
      availability: profile.availability ?? "available",
      location: profile.location ?? "",
      timezone: profile.timezone ?? "",
      languages: (profile.languages ?? []).join(", "),
      website: profile.website ?? "",
      twitter: profile.twitter ?? "",
      github: profile.github ?? "",
      linkedin: profile.linkedin ?? "",
      years_experience: profile.years_experience?.toString() ?? "",
      avatar_url: profile.avatar_url ?? "",
      banner_url: profile.banner_url ?? "",
      email: profile.email ?? "",
      phone: profile.phone ?? "",
      resume_url: profile.resume_url ?? "",
      resume_filename: profile.resume_filename ?? "",
      intro_video_url: profile.intro_video_url ?? "",
    });
    setSkillsList(profile.skills ?? []);
    setCerts((profile.certifications ?? []) as Certification[]);
  }, [profile]);

  const save = useMutation({
    mutationFn: () => {
      return upsertProfile({
        address: address!,
        display_name: f.display_name.trim().slice(0, 80),
        title: f.title.trim().slice(0, 120) || null,
        tagline: f.tagline.trim().slice(0, 160) || null,
        bio: f.bio.trim().slice(0, 2000),
        role: f.role,
        skills: skillsList.map((s) => s.trim()).filter(Boolean).slice(0, 30),
        hourly_rate_usdc: f.hourly_rate_usdc ? Number(f.hourly_rate_usdc) : null,
        availability: f.availability,
        location: f.location.trim() || null,
        timezone: f.timezone.trim() || null,
        languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10),
        website: f.website.trim() || null,
        twitter: f.twitter.trim() || null,
        github: f.github.trim() || null,
        linkedin: f.linkedin.trim() || null,
        years_experience: f.years_experience ? Number(f.years_experience) : null,
        avatar_url: f.avatar_url.trim() || null,
        banner_url: f.banner_url.trim() || null,
        email: f.email.trim() || null,
        phone: f.phone.trim() || null,
        resume_url: f.resume_url.trim() || null,
        resume_filename: f.resume_filename.trim() || null,
        intro_video_url: f.intro_video_url.trim() || null,
        certifications: certs.filter((c) => c.name?.trim()).slice(0, 20),
      });
    },
    onSuccess: () => {
      if (typeof window !== "undefined" && f.role) {
        localStorage.setItem("workchain.dashboard.context", f.role);
      }
      qc.invalidateQueries({ queryKey: ["profile", address] });
      qc.invalidateQueries({ queryKey: ["account-types", address] });
      toast.success("Profile details and role updated successfully!");
    },
  });

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your public profile shown to clients and freelancers.</p>
        </div>
        {address && (
          <Link to="/profile/$address" params={{ address }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            View public profile <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
        className="mt-8 grid gap-6"
      >
        <WnsIdentitySelector address={address} />

        <Section title="Identity">
          <Row>
            <Field label="Display name" required>
              <input required className="input" value={f.display_name} onChange={set("display_name")} />
            </Field>
            <Field label="Professional title">
              <input className="input" value={f.title} onChange={set("title")} placeholder="Senior Solidity Engineer" />
            </Field>
          </Row>
          <Field label="Tagline (short one-liner)">
            <input className="input" maxLength={160} value={f.tagline} onChange={set("tagline")} placeholder="Shipping production-grade DeFi since 2019" />
          </Field>
          <Field label="Bio">
            <textarea className="input min-h-[120px]" value={f.bio} onChange={set("bio")} placeholder="Tell the community about you." />
          </Field>
          <Row>
            <Field label="Avatar">
              <FileUploadField
                address={address}
                kind="avatar"
                accept="image/*"
                preview="image"
                value={f.avatar_url}
                onUploaded={({ url }) => setF((p) => ({ ...p, avatar_url: url }))}
                onClear={() => setF((p) => ({ ...p, avatar_url: "" }))}
              />
            </Field>
            <Field label="Banner">
              <FileUploadField
                address={address}
                kind="banner"
                accept="image/*"
                preview="banner"
                value={f.banner_url}
                onUploaded={({ url }) => setF((p) => ({ ...p, banner_url: url }))}
                onClear={() => setF((p) => ({ ...p, banner_url: "" }))}
              />
            </Field>
          </Row>

          <Field label="Intro video (embed URL)">
            <input className="input" value={f.intro_video_url} onChange={set("intro_video_url")} placeholder="https://www.youtube.com/embed/..." />
          </Field>
        </Section>

        <Section title="Contact (premium-only for viewers)">
          <p className="text-xs text-muted-foreground -mt-2">Non-premium viewers see a locked panel. Premium members and you (owner) can see these.</p>
          <Row>
            <Field label="Email"><input type="email" className="input" value={f.email} onChange={set("email")} placeholder="you@example.com" /></Field>
            <Field label="Phone"><input className="input" value={f.phone} onChange={set("phone")} placeholder="+1 555…" /></Field>
          </Row>
        </Section>

        {f.role !== "client" && f.role !== "anonymous" && (
          <Section title="Resume & Certifications (Freelancer Proof)">
            <Field label="Resume / CV (Optional)">
              <FileUploadField
                address={address}
                kind="resume"
                accept=".pdf,.doc,.docx"
                value={f.resume_url}
                onUploaded={({ url, filename }) => setF((p) => ({ ...p, resume_url: url, resume_filename: filename }))}
                onClear={() => setF((p) => ({ ...p, resume_url: "", resume_filename: "" }))}
                hint="PDF or Word document, up to 15MB pinned to IPFS."
              />
            </Field>
            {f.resume_filename && (
              <p className="text-xs text-muted-foreground">Current file: <span className="font-semibold">{f.resume_filename}</span></p>
            )}
            <Field label="Certifications">
              <CertificationsEditor value={certs} onChange={setCerts} />
            </Field>
          </Section>
        )}

        <Section title="Work & Expertise">
          <Row>
            <Field label="Primary role">
              <select className="input" value={f.role} onChange={set("role")}>
                <option value="freelancer">Freelancer</option>
                <option value="client">Client</option>
                <option value="both">Both</option>
              </select>
            </Field>
            <Field label="Availability">
              <select className="input" value={f.availability} onChange={set("availability")}>
                <option value="available">Available now</option>
                <option value="part_time">Part-time</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Not accepting work</option>
              </select>
            </Field>
          </Row>
          <Row>
            <Field label="Hourly rate (USDC)">
              <input type="number" min={0} className="input" value={f.hourly_rate_usdc} onChange={set("hourly_rate_usdc")} placeholder="80" />
            </Field>
            <Field label="Years of experience">
              <input type="number" min={0} className="input" value={f.years_experience} onChange={set("years_experience")} />
            </Field>
          </Row>

          <div>
            <div className="text-xs font-semibold mb-1.5">Skills & Vertical Expertise</div>
            <SkillsSelector value={skillsList} onChange={setSkillsList} maxSkills={30} />
          </div>

          <Field label="Languages (comma separated)">
            <input className="input" value={f.languages} onChange={set("languages")} placeholder="English, French, Spanish" />
          </Field>
        </Section>

        <Section title="Location">
          <Row>
            <Field label="Location">
              <input className="input" value={f.location} onChange={set("location")} placeholder="Remote / Berlin, DE" />
            </Field>
            <Field label="Timezone">
              <input className="input" value={f.timezone} onChange={set("timezone")} placeholder="UTC+1" />
            </Field>
          </Row>
        </Section>

        <Section title="Links">
          <Row>
            <Field label="Website"><input className="input" value={f.website} onChange={set("website")} placeholder="https://..." /></Field>
            <Field label="GitHub"><input className="input" value={f.github} onChange={set("github")} placeholder="username" /></Field>
          </Row>
          <Row>
            <Field label="Twitter / X"><input className="input" value={f.twitter} onChange={set("twitter")} placeholder="username" /></Field>
            <Field label="LinkedIn"><input className="input" value={f.linkedin} onChange={set("linkedin")} placeholder="username" /></Field>
          </Row>
        </Section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={save.isPending}
            className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
          >
            {save.isPending ? "Saving…" : "Save profile"}
          </button>
          {save.isSuccess && <span className="text-sm text-success font-semibold">Saved successfully.</span>}
          {save.isError && <span className="text-sm text-destructive font-semibold">{(save.error as Error).message}</span>}
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-bold">{title}</h2>
      {children}
    </div>
  );
}
function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid sm:grid-cols-2 gap-4">{children}</div>;
}
function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs font-semibold mb-1">{label}{required && <span className="text-destructive"> *</span>}</div>
      {children}
    </label>
  );
}
