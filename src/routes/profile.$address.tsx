import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import {
  getProfile,
  listJobsForClient,
  listProposalsForFreelancer,
  normalizeAddress,
  shortAddress,
  upsertProfile,
} from "@/lib/marketplace";

export const Route = createFileRoute("/profile/$address")({
  component: ProfilePage,
});

function ProfilePage() {
  const { address: routeAddress } = Route.useParams();
  const { address: connected } = useAccount();
  const qc = useQueryClient();

  const isOwner =
    !!connected && normalizeAddress(connected) === normalizeAddress(routeAddress);

  const { data: profile } = useQuery({
    queryKey: ["profile", routeAddress],
    queryFn: () => getProfile(routeAddress),
  });
  const { data: postedJobs = [] } = useQuery({
    queryKey: ["client-jobs", routeAddress],
    queryFn: () => listJobsForClient(routeAddress),
  });
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", routeAddress],
    queryFn: () => listProposalsForFreelancer(routeAddress),
  });

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [role, setRole] = useState("freelancer");

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? "");
      setBio(profile.bio ?? "");
      setSkills(profile.skills.join(", "));
      setRole(profile.role);
    }
  }, [profile]);

  const save = useMutation({
    mutationFn: upsertProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", routeAddress] });
      setEditing(false);
    },
  });

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected) return;
    save.mutate({
      address: connected,
      display_name: displayName.trim().slice(0, 80),
      bio: bio.trim().slice(0, 1000),
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20),
      role,
    });
  };

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl border border-border bg-card p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">{profile?.role ?? "Freelancer"}</div>
              <h1 className="mt-2 font-display font-black text-3xl md:text-4xl tracking-tight">
                {profile?.display_name || shortAddress(routeAddress)}
              </h1>
              <div className="mt-2 font-mono text-sm text-muted-foreground break-all">{routeAddress}</div>
            </div>
            {isOwner && !editing && (
              <button
                onClick={() => setEditing(true)}
                className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition"
              >
                {profile ? "Edit profile" : "Create profile"}
              </button>
            )}
          </div>

          {!editing && profile?.bio && (
            <p className="mt-6 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">{profile.bio}</p>
          )}
          {!editing && profile && profile.skills.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span key={s} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">{s}</span>
              ))}
            </div>
          )}

          {editing && isOwner && (
            <form onSubmit={onSave} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-semibold">Display name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={80}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={5}
                  maxLength={1000}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold">Skills (comma separated)</label>
                  <input
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    placeholder="Solidity, React, Design"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold">Primary role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="freelancer">Freelancer</option>
                    <option value="client">Client</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={save.isPending}
                  className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
                >
                  {save.isPending ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-md border border-border px-6 py-2.5 text-sm font-bold hover:bg-muted transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="mt-10 grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-bold text-xl">Jobs posted ({postedJobs.length})</h2>
            <div className="mt-4 space-y-3">
              {postedJobs.map((j) => (
                <Link
                  key={j.id}
                  to="/jobs/$jobId"
                  params={{ jobId: j.id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="font-semibold text-sm">{j.title}</div>
                    <div className="text-xs font-bold">${Number(j.budget_usdc).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
              {postedJobs.length === 0 && (
                <p className="text-sm text-muted-foreground">No jobs posted yet.</p>
              )}
            </div>
          </div>
          <div>
            <h2 className="font-bold text-xl">Proposals submitted ({proposals.length})</h2>
            <div className="mt-4 space-y-3">
              {proposals.map((p) => (
                <Link
                  key={p.id}
                  to="/jobs/$jobId"
                  params={{ jobId: p.job_id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="text-sm text-muted-foreground line-clamp-1">{p.message}</div>
                    <div className="text-xs font-bold">${Number(p.bid_usdc).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
              {proposals.length === 0 && (
                <p className="text-sm text-muted-foreground">No proposals submitted yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
