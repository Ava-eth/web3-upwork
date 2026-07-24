import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { useNavigate } from "@tanstack/react-router";
import { Plus, Trash2, Calendar } from "lucide-react";
import { 
  useCreateEscrowContract, 
  useApproveToken,
  getUSDCAddress,
  getEscrowAddress,
  type MilestoneData 
} from "@/lib/escrow-contract";
import { createJob } from "@/lib/marketplace";
import { toast } from "sonner";

export function CreateEscrowJob() {
  const { address } = useAccount();
  const chainId = useChainId();
  const navigate = useNavigate();

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [freelancerAddress, setFreelancerAddress] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  
  // Milestones
  const [milestones, setMilestones] = useState<MilestoneData[]>([
    { amount: "", description: "", deadline: new Date() }
  ]);

  // Contract hooks
  const { approve, isPending: isApproving } = useApproveToken();
  const { createContract, isPending: isCreating, isSuccess } = useCreateEscrowContract();

  const totalBudget = milestones.reduce((sum, m) => {
    const amount = parseFloat(m.amount || "0");
    return sum + amount;
  }, 0);

  const addMilestone = () => {
    setMilestones([
      ...milestones,
      { amount: "", description: "", deadline: new Date() }
    ]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length > 1) {
      setMilestones(milestones.filter((_, i) => i !== index));
    }
  };

  const updateMilestone = (
    index: number,
    field: keyof MilestoneData,
    value: string | Date
  ) => {
    const updated = [...milestones];
    updated[index] = { ...updated[index], [field]: value };
    setMilestones(updated);
  };

  const addTag = () => {
    if (tagInput && !tags.includes(tagInput)) {
      setTags([...tags, tagInput]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!address) {
      toast.error("Please connect your wallet");
      return;
    }

    if (!freelancerAddress || !title || !description) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (milestones.some(m => !m.amount || !m.description)) {
      toast.error("Please complete all milestone details");
      return;
    }

    if (totalBudget <= 0) {
      toast.error("Total budget must be greater than 0");
      return;
    }

    try {
      // Step 1: Create job in database
      const job = await createJob({
        client_address: address,
        title,
        description,
        budget_usdc: totalBudget,
        hourly_rate_min: null,
        hourly_rate_max: null,
        contract_type: "fixed",
        job_type: "freelance",
        experience_level: "mid",
        location: "remote",
        duration_weeks: null,
        currency: "USDC",
        organization_id: null,
        tags,
      });

      // Step 2: Approve USDC spending
      toast.info("Approving USDC...");
      const usdcAddress = getUSDCAddress(chainId);
      const escrowAddress = getEscrowAddress(chainId);
      
      await approve(usdcAddress, escrowAddress, totalBudget.toString());
      
      // Step 3: Create escrow contract
      toast.info("Creating escrow contract...");
      await createContract({
        freelancerAddress: freelancerAddress as `0x${string}`,
        paymentToken: usdcAddress,
        totalAmount: totalBudget.toString(),
        milestones,
        ipfsHash: `job-${job.id}` // In production, upload to IPFS
      }, chainId);

      toast.success("Job created with escrow!");
      navigate({ to: `/jobs/${job.id}` });
    } catch (error) {
      console.error(error);
      toast.error("Failed to create job");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8">Post Job with Escrow</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-bold">Job Details</h2>
          
          <div>
            <label className="block text-sm font-medium mb-2">
              Job Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md"
              placeholder="e.g., Solidity Developer for DeFi Protocol"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Description *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="w-full px-3 py-2 border border-border rounded-md"
              placeholder="Describe the job requirements, deliverables, and expectations..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Freelancer Wallet Address *
            </label>
            <input
              type="text"
              value={freelancerAddress}
              onChange={(e) => setFreelancerAddress(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md font-mono text-sm"
              placeholder="0x..."
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              The wallet address of the freelancer you want to hire
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Skills/Tags
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                className="flex-1 px-3 py-2 border border-border rounded-md"
                placeholder="Add a tag"
              />
              <button
                type="button"
                onClick={addTag}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-muted rounded-full text-sm flex items-center gap-2"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Milestones</h2>
            <button
              type="button"
              onClick={addMilestone}
              className="flex items-center gap-2 px-3 py-2 bg-muted rounded-md hover:bg-muted/80"
            >
              <Plus className="w-4 h-4" />
              Add Milestone
            </button>
          </div>

          <p className="text-sm text-muted-foreground">
            Break down the project into milestones. Funds will be released as each milestone is approved.
          </p>

          {milestones.map((milestone, index) => (
            <div
              key={index}
              className="border border-border rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Milestone {index + 1}</h3>
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMilestone(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Amount (USDC) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={milestone.amount}
                    onChange={(e) =>
                      updateMilestone(index, "amount", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-border rounded-md"
                    placeholder="1000"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Deadline *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={milestone.deadline.toISOString().split('T')[0]}
                      onChange={(e) =>
                        updateMilestone(index, "deadline", new Date(e.target.value))
                      }
                      className="w-full px-3 py-2 border border-border rounded-md"
                      required
                    />
                    <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Description *
                </label>
                <textarea
                  value={milestone.description}
                  onChange={(e) =>
                    updateMilestone(index, "description", e.target.value)
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-border rounded-md"
                  placeholder="What should be delivered for this milestone?"
                  required
                />
              </div>
            </div>
          ))}

          <div className="mt-4 p-4 bg-muted rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Total Budget:</span>
              <span className="text-2xl font-bold">${totalBudget.toFixed(2)} USDC</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate({ to: "/jobs" })}
            className="px-6 py-3 border border-border rounded-md hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isApproving || isCreating}
            className="flex-1 px-6 py-3 bg-foreground text-background rounded-md font-bold hover:opacity-90 disabled:opacity-50"
          >
            {isApproving
              ? "Approving USDC..."
              : isCreating
              ? "Creating Escrow..."
              : "Create Job with Escrow"}
          </button>
        </div>

        <div className="text-sm text-muted-foreground bg-muted p-4 rounded-lg">
          <h4 className="font-semibold mb-2">How it works:</h4>
          <ol className="list-decimal list-inside space-y-1">
            <li>You approve USDC spending for the escrow contract</li>
            <li>Funds are locked in smart contract escrow</li>
            <li>Freelancer completes each milestone</li>
            <li>You approve milestone and funds are released automatically</li>
            <li>2.5% platform fee is deducted from each payment</li>
          </ol>
        </div>
      </form>
    </div>
  );
}
