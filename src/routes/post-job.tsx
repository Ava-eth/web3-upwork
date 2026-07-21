import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { createJob } from "@/lib/marketplace";
import { openWalletError, UserConnectButton } from "@/components/wallet-error-modal";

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
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);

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
    const budgetNum = Number(budget);
    if (!title.trim() || !description.trim() || !Number.isFinite(budgetNum) || budgetNum < 0) {
      setError("Please fill in all fields with a valid budget.");
      return;
    }
    create.mutate({
      client_address: address,
      title: title.trim().slice(0, 140),
      description: description.trim().slice(0, 5000),
      budget_usdc: budgetNum,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
    });
  };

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
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold">Budget (USDC)</label>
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
            <div>
              <label className="text-sm font-semibold">Tags (comma separated)</label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="Solidity, Foundry, DeFi"
              />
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
