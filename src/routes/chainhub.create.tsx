import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, BadgeCheck, Shield } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { listOrganisationsForOwner } from "@/lib/marketplace";
import {
  createCampaign, createTask,
  CATEGORY_LABEL, CONTRIBUTION_LABEL, REWARD_LABEL,
  type CampaignCategory, type ContributionType, type RewardType,
} from "@/lib/chainhub";
import { CampaignRequirementsEditor } from "@/components/chainhub/campaign-requirements-editor";
import { saveRequirementsForCampaign, type RequirementRule } from "@/lib/chainhub-requirements";

export const Route = createFileRoute("/chainhub/create")({
  head: () => ({
    meta: [
      { title: "Launch a ChainHub campaign | WORK CHAIN" },
      { name: "description", content: "Publish quests, bounties and community missions with custom eligibility and task requirements." },
      { property: "og:url", content: "https://app.workchain.website/chainhub/create" },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/chainhub/create" }],
  }),
  component: CreateCampaign,
});

type Draft = {
  title: string;
  description: string;
  contribution_type: ContributionType;
  reward_type: RewardType;
  reward_amount: string;
};

function CreateCampaign() {
  const { address, isConnected } = useAccount();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CampaignCategory>("quest");
  const [rewardPool, setRewardPool] = useState("");
  const [rewardSummary, setRewardSummary] = useState("");
  const [requirements, setRequirements] = useState<Array<Omit<RequirementRule, "campaign_id">>>([]);
  const [tasks, setTasks] = useState<Draft[]>([
    { title: "", description: "", contribution_type: "article", reward_type: "usdc", reward_amount: "" },
  ]);

  const { data: orgs = [], isLoading: loadingOrgs } = useQuery({
    queryKey: ["organisations", address],
    queryFn: () => listOrganisationsForOwner(address!),
    enabled: !!address,
  });
  const org = orgs[0];

  const create = useMutation({
    mutationFn: async () => {
      if (!address || !org) throw new Error("Organisation required");
      const c = await createCampaign({
        organization_id: org.id,
        owner_address: address,
        title, description, category,
        reward_pool_usdc: Number(rewardPool || 0),
        reward_summary: rewardSummary || undefined,
      });

      // Save configured eligibility requirements
      if (requirements.length > 0) {
        await saveRequirementsForCampaign(c.id, requirements);
      }

      // Save tasks
      for (const [i, t] of tasks.entries()) {
        if (!t.title) continue;
        await createTask({
          campaign_id: c.id,
          title: t.title,
          description: t.description,
          contribution_type: t.contribution_type,
          reward_type: t.reward_type,
          reward_amount: Number(t.reward_amount || 0),
          order_index: i,
        });
      }
      return c;
    },
    onSuccess: (c) => {
      toast.success("Campaign launched with eligibility gating!");
      navigate({ to: "/chainhub/$campaignId", params: { campaignId: c.id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!isConnected || !address) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-6 py-20 text-center">
          <h1 className="font-display font-black text-3xl">Connect your wallet</h1>
          <p className="mt-2 text-muted-foreground">Only organisations can launch ChainHub campaigns.</p>
          <div className="mt-6 flex justify-center"><UserConnectButton /></div>
        </div>
      </ResponsiveLayout>
    );
  }

  if (!loadingOrgs && !org) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-6 py-20 text-center">
          <BadgeCheck className="h-8 w-8 mx-auto text-primary" />
          <h1 className="mt-3 font-display font-black text-3xl">Only organisations publish quests</h1>
          <p className="mt-2 text-muted-foreground">
            Freelancer accounts contribute to quests — they can't create them. Set up an organisation to unlock the publishing console.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard/workspace" className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-foreground text-background font-semibold">Create an organisation</Link>
            <Link to="/chainhub" className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-border font-semibold">Browse quests instead</Link>
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <h1 className="font-display font-black text-3xl md:text-4xl">Launch a campaign</h1>
        <p className="mt-2 text-muted-foreground">Publishing as <span className="font-semibold text-foreground">{org?.name}</span></p>

        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="mt-8 space-y-6">
          <Card title="Campaign details">
            <Field label="Title">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Design a mascot for our launch" />
            </Field>
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value as CampaignCategory)} className="input">
                {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Description">
              <textarea required value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="input" placeholder="What are you asking the community to do?" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Reward pool (USDC)">
                <input type="number" min="0" step="0.01" value={rewardPool} onChange={(e) => setRewardPool(e.target.value)} className="input" placeholder="1000" />
              </Field>
              <Field label="Reward summary">
                <input value={rewardSummary} onChange={(e) => setRewardSummary(e.target.value)} className="input" placeholder="USDC + NFT badge + XP" />
              </Field>
            </div>
          </Card>

          {/* Gating & Eligibility Requirements Section */}
          <Card title="Eligibility & Gating Requirements">
            <CampaignRequirementsEditor
              requirements={requirements}
              onChange={setRequirements}
            />
          </Card>

          <Card title="Tasks" action={
            <button type="button" onClick={() => setTasks([...tasks, { title: "", description: "", contribution_type: "article", reward_type: "usdc", reward_amount: "" }])} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
              <Plus className="h-4 w-4" /> Add task
            </button>
          }>
            {tasks.map((t, i) => (
              <div key={i} className="rounded-md border border-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm">Task {i + 1}</div>
                  {tasks.length > 1 && (
                    <button type="button" onClick={() => setTasks(tasks.filter((_, x) => x !== i))} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <input value={t.title} onChange={(e) => updateTask(i, "title", e.target.value)} className="input" placeholder="Task title" />
                <textarea value={t.description} onChange={(e) => updateTask(i, "description", e.target.value)} rows={2} className="input" placeholder="What to submit and how it's judged" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={t.contribution_type} onChange={(e) => updateTask(i, "contribution_type", e.target.value as ContributionType)} className="input">
                    {Object.entries(CONTRIBUTION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <select value={t.reward_type} onChange={(e) => updateTask(i, "reward_type", e.target.value as RewardType)} className="input">
                    {Object.entries(REWARD_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <input type="number" min="0" step="0.01" value={t.reward_amount} onChange={(e) => updateTask(i, "reward_amount", e.target.value)} className="input" placeholder="Amount / points" />
                </div>
              </div>
            ))}
          </Card>

          <div className="flex gap-3">
            <button type="button" onClick={() => navigate({ to: "/chainhub" })} className="px-5 py-3 rounded-md border border-border font-semibold">Cancel</button>
            <button type="submit" disabled={create.isPending} className="flex-1 px-5 py-3 rounded-md bg-foreground text-background font-semibold disabled:opacity-50">
              {create.isPending ? "Launching…" : "Launch campaign"}
            </button>
          </div>
        </form>
      </div>
    </ResponsiveLayout>
  );

  function updateTask<K extends keyof Draft>(i: number, key: K, value: Draft[K]) {
    setTasks((prev) => prev.map((t, idx) => idx === i ? { ...t, [key]: value } : t));
  }
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-lg">{title}</h2>
        {action}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{label}</div>{children}</label>;
}
