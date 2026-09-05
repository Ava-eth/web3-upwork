/**
 * WorkChain 24/7 AI Protocol Knowledge & Conversational Reasoning Engine
 */

export interface SupportMessage {
  id: string;
  sender: "user" | "agent";
  text: string;
  timestamp: string;
  suggestedActions?: { label: string; href?: string; actionType?: string }[];
  contractChips?: { name: string; address: string }[];
}

export const WORKCHAIN_KNOWLEDGE_BASE = {
  network: {
    name: "WorkChain Testnet",
    chainId: 1114,
    hexChainId: "0x45A",
    rpcUrl: "https://rpc.workchain.website",
    explorerUrl: "https://explorer.workchain.website",
    gasToken: "WORK (18 decimals)",
  },
  contracts: [
    {
      name: "AnonymousStakingVault",
      address: "0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B",
      desc: "Manages Anonymous Ghost staking tier (200,000 WORK) and malicious dispute slashing.",
    },
    {
      name: "WorkEscrowVault",
      address: "0xC491d958332037BB792400c10A0CD5EDAAe18062",
      desc: "Core non-custodial smart escrow factory contract for milestone funding, approvals, and instant payouts.",
    },
    {
      name: "DistributionContract",
      address: "0xd15d2340ef906ca370d1176bce08f7572c917023",
      desc: "Distribution Contract (DC) pooling 70% application bond fee yield and ChainHub quest rewards.",
    },
    {
      name: "WorkNameService",
      address: "0x7FB890779965F0131c31691060010A92492EC918",
      desc: "Sovereign on-chain username registry (.work domains) storing portable reviews and trust metrics.",
    },
    {
      name: "WorkchainFaucet",
      address: "0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA",
      desc: "Distributes gasless testnet WORK tokens every 24 hours per wallet.",
    },
    {
      name: "QuestBadgeFactory",
      address: "0xef3f925b7009b0926faedffd490a6efb5ab29f1e",
      desc: "On-chain quest completion NFT badge factory.",
    },
  ],
};

export const QUICK_STARTER_PROMPTS = [
  "What are the 2 types of staking?",
  "How does escrow work?",
  "How do I add WorkChain to MetaMask?",
  "What is Abstract Yield Staking?",
  "What is Anonymous Ghost staking?",
  "What are the contract addresses?",
];

export function generateSupportAgentResponse(userQuery: string): SupportMessage {
  const q = userQuery.toLowerCase().trim();
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // 1. Staking (Both Types: Abstract Yield vs Anonymous Ghost)
  if (
    q.includes("stake") ||
    q.includes("staking") ||
    q.includes("2 types") ||
    q.includes("abstract") ||
    q.includes("yield") ||
    q.includes("ghost") ||
    q.includes("200,000") ||
    q.includes("200000")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🥩 The 2 Types of Staking on WorkChain

WorkChain has **two distinct staking systems** designed for completely different purposes:

---

#### 🌟 1. Abstract Yield & Pro Staking (Open to ALL Users)
- **Who it is for:** Any freelancer, client, or token holder (verified or regular).
- **70% Real Yield Distribution:** 70% of every application bond fee ($0.10 - $5.00) spent across the network is sent to the Distribution Contract (DC) and paid continuously to WORK stakers.
- **Reputation Perks:** Unlocks Pro Freelancer badges (Tier 1/2/3), discounted bond fees, and higher profile search ranking.
- **Self-Custodial:** Staked tokens remain under self-custody with a 7-day unbonding period.

---

#### 👻 2. Anonymous Ghost Security Staking (200,000 WORK)
- **Who it is for:** Pseudonymous users who choose **not** to undergo KYC identity verification.
- **Anti-Fraud Collateral:** Deposited into the \`AnonymousStakingVault\` to guarantee honesty without dox.
- **Dispute Slashing:** If an anonymous user commits fraud, non-delivery, or scam, their 200,000 WORK stake is slashed during arbitration to reimburse the victim.
- **Platform Fee:** 7.00% fee for anonymous accounts vs. 0.00% for KYC-verified accounts.`,
      suggestedActions: [
        { label: "Open Staking Dashboard", href: "/dashboard/staking" },
        { label: "Read Staking Docs", href: "/docs#staking-rules" },
        { label: "WORK Tokenomics", href: "/work-token" },
      ],
    };
  }

  // 2. "How are you built?" / "Who are you?"
  if (
    q.includes("how are you built") ||
    q.includes("how were you built") ||
    q.includes("who built you") ||
    q.includes("who are you") ||
    q.includes("what are you")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🤖 About the WorkChain AI Support Agent

I am the **native 24/7 protocol intelligence agent** built specifically for the WorkChain Layer 2 ecosystem.

- **Engine:** Native zero-overhead agent with full knowledge of WorkChain OP Stack L2 (Chain ID 1114).
- **Knowledge Base:** Verified smart contracts, dual-staking mechanics (Abstract Yield + Anonymous Ghost), non-custodial escrow, and WNS registry.
- **On-Chain Actions:** Capable of generating 1-click wallet RPC connections and direct Blockscout explorer links.`,
      suggestedActions: [
        { label: "Read Protocol Docs", href: "/docs" },
        { label: "View Blockscout Explorer", href: "https://explorer.workchain.website" },
      ],
    };
  }

  // 3. Smart Contracts
  if (q.includes("contract") || q.includes("address") || q.includes("explorer") || q.includes("deployed")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 📜 Verified Smart Contracts on WorkChain

All smart contracts are active on the [WorkChain Blockscout Explorer](https://explorer.workchain.website):

1. **WorkEscrowVault (Factory)**: \`0xC491d958332037BB792400c10A0CD5EDAAe18062\`
   - Manages non-custodial milestone funding, approvals, and instant payouts.
2. **DistributionContract (DC)**: \`0xd15d2340ef906ca370d1176bce08f7572c917023\`
   - Staker 70% real-yield fee distribution & ChainHub campaign reward claims.
3. **WorkNameService (.work)**: \`0x7FB890779965F0131c31691060010A92492EC918\`
   - Sovereign username registry and on-chain trust reputation records.
4. **WorkchainFaucet**: \`0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA\`
   - Gasless 24-hour drip for testnet WORK tokens (Funded with 10,500 WORK).
5. **QuestBadgeFactory**: \`0xef3f925b7009b0926faedffd490a6efb5ab29f1e\`
   - Deploys on-chain NFT quest badge collections for completed achievements.
6. **AnonymousStakingVault**: \`0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B\`
   - Enforces the 200,000 WORK Anonymous Ghost security collateral and dispute slashing.`,
      contractChips: WORKCHAIN_KNOWLEDGE_BASE.contracts,
      suggestedActions: [
        { label: "Open Blockscout Explorer", href: "https://explorer.workchain.website" },
        { label: "Claim Free WORK Gas", href: "/get-work" },
      ],
    };
  }

  // 4. MetaMask / RPC
  if (q.includes("metamask") || q.includes("wallet") || q.includes("rpc") || q.includes("network") || q.includes("chain id") || q.includes("add chain")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🌐 Network Parameters & Wallet Configuration

- **Network Name**: WorkChain Testnet
- **RPC URL**: \`https://rpc.workchain.website\`
- **Chain ID**: \`1114\` (\`0x45A\`)
- **Currency Symbol**: \`WORK\` (18 decimals)
- **Block Explorer**: \`https://explorer.workchain.website\``,
      suggestedActions: [
        { label: "⚡ 1-Click Add to Wallet", actionType: "add_chain" },
        { label: "Check Network Status", href: "/chain" },
        { label: "Claim Testnet WORK", href: "/get-work" },
      ],
    };
  }

  // 5. Escrow
  if (q.includes("escrow") || q.includes("payout") || q.includes("payment") || q.includes("milestone") || q.includes("deposit")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🛡️ Smart Escrow Protection

WorkChain uses the on-chain \`WorkEscrowVault\` to secure all payments:

1. **Upfront Milestone Locking:** Clients deposit project funds into smart escrow before work starts.
2. **Delivery & Approval:** Freelancers submit deliverables directly through the encrypted contract room.
3. **Instant Automated Release:** When the client approves, funds transfer immediately to the freelancer's wallet in under 1 second.
4. **No 14-Day Bank Delays:** Non-custodial and instant.`,
      suggestedActions: [
        { label: "Browse Verified Jobs", href: "/jobs" },
        { label: "Post a Job (0% Fee)", href: "/post-job" },
      ],
    };
  }

  // 6. Errands
  if (q.includes("errand") || q.includes("video") || q.includes("physical") || q.includes("gps") || q.includes("proximity")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### ⚡ Local Errands & Real-World Task Verification

- **500m GPS Proximity Check:** Haversine distance calculations ensure the runner is on-site before initiating proofs.
- **SHA-256 Video Hashing:** Video proofs recorded in-browser are cryptographically hashed using Web Crypto SHA-256 and stored locally in IndexedDB.
- **24-Hour Auto-Release:** If proof is submitted and the client is unresponsive for 24 hours, funds automatically release to the runner.`,
      suggestedActions: [
        { label: "Explore Local Errands", href: "/errands" },
        { label: "Post an Errand", href: "/post-job" },
      ],
    };
  }

  // Default fallback
  return {
    id: crypto.randomUUID(),
    sender: "agent",
    timestamp: time,
    text: `### WorkChain Protocol Assistant

I can help answer any question about **WorkChain L2** (Chain ID \`1114\`):

- **Dual Staking:** Abstract Yield Staking (70% Fee Share) vs Anonymous Ghost Collateral (200k WORK)
- **Smart Contracts:** \`WorkEscrowVault\`, \`DistributionContract\`, \`WorkNameService\`, \`WorkchainFaucet\`
- **Wallet Setup:** Adding WorkChain to MetaMask with 1-click
- **Zero Commission:** 0% platform fee for verified freelancers
- **Errands:** 500m GPS validation & SHA-256 video proofs`,
    suggestedActions: [
      { label: "Staking Hub", href: "/dashboard/staking" },
      { label: "Add WorkChain to Wallet", actionType: "add_chain" },
      { label: "Verified Contracts", href: "https://explorer.workchain.website" },
    ],
  };
}
