import { useState } from "react";
import { Plus, X, Check, Search } from "lucide-react";

export const CATEGORIZED_SKILLS: Record<string, { label: string; skills: string[] }> = {
  engineering: {
    label: "Engineering & Web3 Dev",
    skills: [
      "Solidity", "Rust", "Foundry", "Hardhat", "EVM", "React", "TypeScript",
      "Next.js", "viem / wagmi", "Go", "Python", "Move", "Substrate",
      "Smart Contracts", "DeFi Architecture", "Docker / K8s", "GraphQL / Indexers"
    ]
  },
  ai: {
    label: "AI & Automation",
    skills: [
      "AI Agents", "LangGraph", "n8n", "Zapier", "Make", "Prompt Engineering",
      "LLMs & RAG", "vLLM / Inference", "PyTorch", "Model Fine-tuning",
      "Vector DBs", "AI Safety / Red Teaming", "No-Code Automation"
    ]
  },
  security: {
    label: "Security & Auditing",
    skills: [
      "Smart Contract Auditing", "Slither / Echidna", "Formal Verification",
      "Penetration Testing", "Security Research", "Bug Bounty", "DevSecOps", "Zero-Knowledge Proofs"
    ]
  },
  design: {
    label: "Design & Creative",
    skills: [
      "UI/UX Design", "Figma", "Design Systems", "Brand Identity", "3D Modeling / Blender",
      "Motion Graphics", "Video Editing", "Generative Art", "NFT Artwork"
    ]
  },
  product: {
    label: "Product & Project Management",
    skills: [
      "Product Strategy", "Technical Product Management", "Agile / Scrum", "User Research",
      "Roadmapping", "JIRA", "dApp UX Design", "Feature Specifications"
    ]
  },
  marketing: {
    label: "Marketing & Growth",
    skills: [
      "Growth Hacking", "Content Writing", "SEO & Technical Copy", "X / Twitter Growth",
      "KOL & Influencer Management", "Public Relations (PR)", "Community GTM", "Lifecycle Marketing"
    ]
  },
  community: {
    label: "Community & DevRel",
    skills: [
      "Discord Management", "Telegram Operations", "Developer Relations", "Community Moderation",
      "Ambassador Programs", "Technical Documentation", "Virtual Events & AMA Hosting"
    ]
  },
  research: {
    label: "Research & Economics",
    skills: [
      "Tokenomics Design", "Crypto Economics", "Game Theory Modeling", "DeFi Protocol Research",
      "Mechanism Design", "Cryptography & Mathematics", "Governance Analysis"
    ]
  },
  data: {
    label: "Data & On-Chain Analytics",
    skills: [
      "Dune Analytics", "SQL", "On-Chain Forensics", "Flipside Crypto", "Python Data Science",
      "Data Pipelines", "Dashboard Engineering", "Graph Protocol Subgraphs"
    ]
  },
  finance: {
    label: "Finance, Capital & Token Launch",
    skills: [
      "Token Launch / IDO Ops", "Market Making & Liquidity", "Crypto Accounting",
      "Crypto Taxation", "Treasury Management", "Financial Modeling", "Investor Relations"
    ]
  },
  operations: {
    label: "Operations & DAO Governance",
    skills: [
      "DAO Operations", "Snapshot & Tally Governance", "Multi-Sig Ops (Safe)",
      "Technical Recruiting", "Process Automation", "Team Coordination"
    ]
  },
  legal: {
    label: "Legal & Compliance",
    skills: [
      "Crypto Regulatory Law", "KYC / AML Compliance", "DAO Legal Structuring",
      "Commercial Contracts", "IP & Trademark Law", "Cross-Border Jurisdictions"
    ]
  },
  errands: {
    label: "Errands & IRL Physical Work",
    skills: [
      "Hardware Delivery", "Event Booth Staffing", "IRL Mystery Shopping",
      "Physical Document Signing", "Hardware Wallet Recovery", "Data Center Inspections",
      "On-Site Photography & Video Proof"
    ]
  }
};

interface SkillsSelectorProps {
  value: string[]; // List of selected skills
  onChange: (skills: string[]) => void;
  maxSkills?: number;
}

export function SkillsSelector({ value = [], onChange, maxSkills = 30 }: SkillsSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<string>("engineering");
  const [searchQuery, setSearchQuery] = useState<string>(" ");
  const [customSkill, setCustomSkill] = useState<string>("");
  const [showCustomInput, setShowCustomInput] = useState<boolean>(false);

  const toggleSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (value.includes(trimmed)) {
      onChange(value.filter((s) => s !== trimmed));
    } else {
      if (value.length >= maxSkills) return;
      onChange([...value, trimmed]);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSkill.trim();
    if (trimmed && !value.includes(trimmed)) {
      if (value.length < maxSkills) {
        onChange([...value, trimmed]);
      }
      setCustomSkill("");
      setShowCustomInput(false);
    }
  };

  const cleanSearch = searchQuery.trim();
  const allCategorizedSkills = Object.values(CATEGORIZED_SKILLS).flatMap((c) => c.skills);
  const matchingSkills = cleanSearch
    ? Array.from(new Set(allCategorizedSkills)).filter((s) =>
        s.toLowerCase().includes(cleanSearch.toLowerCase())
      )
    : CATEGORIZED_SKILLS[activeCategory]?.skills || [];

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card/60 p-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Selected Skills ({value.length} / {maxSkills})
          </span>
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs text-muted-foreground hover:text-destructive transition"
            >
              Clear all
            </button>
          )}
        </div>

        {value.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-1">
            No skills selected yet. Select from the categories below or click &quot;Other&quot; to add your own.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto p-1.5 rounded-lg bg-background/80 border border-border">
            {value.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 transition-all hover:bg-primary/20"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className="rounded-full p-0.5 hover:bg-primary/30 text-primary transition"
                  aria-label={`Remove ${skill}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-2 border-t border-border/60">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Search all skills (e.g. Solidity, Python, Figma, AI)..."
            value={searchQuery.trim() === "" ? "" : searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {!cleanSearch && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {Object.entries(CATEGORIZED_SKILLS).map(([catKey, cat]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setActiveCategory(catKey)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  activeCategory === catKey
                    ? "bg-foreground text-background font-bold shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 min-h-[90px] max-h-[160px] overflow-y-auto p-1">
        {matchingSkills.map((skill) => {
          const isSelected = value.includes(skill);
          return (
            <button
              key={skill}
              type="button"
              onClick={() => toggleSkill(skill)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                isSelected
                  ? "bg-primary text-primary-foreground border-primary font-bold shadow-sm"
                  : "bg-background border-border text-foreground hover:border-foreground/40 hover:bg-muted/40"
              }`}
            >
              {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 text-muted-foreground" />}
              {skill}
            </button>
          );
        })}

        {!showCustomInput ? (
          <button
            type="button"
            onClick={() => setShowCustomInput(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-dashed border-primary/50 text-primary hover:bg-primary/10 transition"
          >
            <Plus className="w-3 h-3" />
            + Other / Custom Skill
          </button>
        ) : (
          <form onSubmit={handleAddCustom} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              className="px-2.5 py-0.5 text-xs rounded-md border border-primary bg-background focus:outline-none"
              placeholder="Enter skill name..."
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
            />
            <button
              type="submit"
              disabled={!customSkill.trim()}
              className="px-2 py-1 bg-primary text-primary-foreground rounded-md text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCustomInput(false);
                setCustomSkill("");
              }}
              className="p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3 h-3" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
