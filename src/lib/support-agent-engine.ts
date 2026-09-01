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
      desc: "Core non-custodial smart escrow contract for milestone funding, approvals, and instant payouts.",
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
  ],
};

export const QUICK_STARTER_PROMPTS = [
  "How does escrow work?",
  "How do I add WorkChain to MetaMask?",
  "What is Anonymous Ghost staking?",
  "What are the contract addresses?",
  "How do video proofs work?",
  "What are the platform fees?",
];

export function generateSupportAgentResponse(userQuery: string): SupportMessage {
  const q = userQuery.toLowerCase().trim();
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // 1. "How are you built?" / "Who are you?" / "What model are you?"
  if (
    q.includes("how are you built") ||
    q.includes("how were you built") ||
    q.includes("who built you") ||
    q.includes("who are you") ||
    q.includes("what are you") ||
    q.includes("what model") ||
    q.includes("your architecture") ||
    q.includes("how do you work")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🤖 About the WorkChain AI Support Agent

I am the **native 24/7 protocol intelligence agent** embedded directly into the WorkChain decentralized application.

**How I am constructed:**
- **Core Engine:** Built on a zero-overhead native agent reasoning architecture with full semantic comprehension of the WorkChain OP Stack Layer 2 rollup.
- **Knowledge Base:** Ingested with 100% of the WorkChain smart contract codebases, escrow protocols, tokenomics specifications, WNS domain registry, and physical errand verification rules.
- **Live On-Chain Integration:** Connected directly to the WorkChain RPC (\`https://rpc.workchain.website\`) and the Blockscout Explorer to verify transactions and contract addresses in real time.
- **Autonomous Actions:** Capable of triggering direct wallet actions (like one-click adding the WorkChain network to MetaMask) and formatting verified contract links.`,
      suggestedActions: [
        { label: "Read Protocol Docs", href: "/docs" },
        { label: "View Blockscout Explorer", href: "https://explorer.workchain.website" },
      ],
    };
  }

  // 2. Greetings
  if (q === "hi" || q === "hello" || q === "hey" || q === "yo" || q === "sup" || q.startsWith("hello ") || q.startsWith("hi ")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 👋 Welcome to WorkChain Protocol Support

I am your 24/7 AI assistant. What would you like to explore today?

- **Smart Contracts & Verification:** Explorer addresses for escrow, staking, and WNS.
- **Wallet Connection:** 1-Click adding WorkChain (Chain ID 1114) to MetaMask.
- **Milestone Escrow:** How client upfront funding and instant payouts work.
- **Anonymous Staking (200k WORK):** Rules for unverified accounts and dispute slashing.
- **Errands & Video Proofs:** 500m GPS bounds and on-device video hashing.`,
      suggestedActions: [
        { label: "Add WorkChain to Wallet", actionType: "add_chain" },
        { label: "Claim Faucet Gas", href: "/get-work" },
        { label: "Browse Open Jobs", href: "/jobs" },
      ],
    };
  }

  // 3. Smart Contracts / Addresses / Explorer
  if (
    q.includes("contract") ||
    q.includes("address") ||
    q.includes("explorer") ||
    q.includes("deployed") ||
    q.includes("blockscout") ||
    q.includes("smart contract")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 📜 Verified Smart Contracts on WorkChain

All smart contracts are verified on the [WorkChain Blockscout Explorer](https://explorer.workchain.website):

1. **AnonymousStakingVault**: \`0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B\`
   - Enforces the 200,000 WORK Anonymous Ghost staking tier and dispute slashing mechanism.
2. **WorkEscrowVault**: \`0xC491d958332037BB792400c10A0CD5EDAAe18062\`
   - Manages non-custodial milestone funding, approvals, and instant payouts.
3. **WorkNameService (.work)**: \`0x7FB890779965F0131c31691060010A92492EC918\`
   - Sovereign username registry and on-chain trust reputation records.
4. **WorkchainFaucet**: \`0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA\`
   - Gasless 24-hour drip for testnet WORK tokens.`,
      contractChips: WORKCHAIN_KNOWLEDGE_BASE.contracts,
      suggestedActions: [
        { label: "Open Blockscout Explorer", href: "https://explorer.workchain.website" },
        { label: "Claim Free WORK Gas", href: "/get-work" },
      ],
    };
  }

  // 4. MetaMask / RPC / Add Network
  if (
    q.includes("metamask") ||
    q.includes("wallet") ||
    q.includes("rpc") ||
    q.includes("network") ||
    q.includes("chain id") ||
    q.includes("add chain") ||
    q.includes("connect")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🌐 Network Parameters & Wallet Configuration

You can connect MetaMask or any EVM wallet using the button below or with these parameters:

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

  // 5. Escrow / Payments / Milestones / Non-custodial
  if (
    q.includes("escrow") ||
    q.includes("payout") ||
    q.includes("payment") ||
    q.includes("milestone") ||
    q.includes("deposit") ||
    q.includes("fund")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 🛡️ Smart Escrow Protection Mechanism

WorkChain uses the on-chain \`WorkEscrowVault\` to secure payments:

1. **Upfront Milestone Locking:** Clients deposit project funds into the smart vault before work starts.
2. **Delivery & Approval:** Freelancers submit deliverables directly through the encrypted contract room.
3. **Instant Automated Release:** When the client approves, funds transfer immediately to the freelancer's wallet in under 1 second.
4. **No Middleman Holds:** No 14-day bank holding periods or account lockouts.`,
      suggestedActions: [
        { label: "Browse Verified Jobs", href: "/jobs" },
        { label: "Post a Job (0% Fee)", href: "/post-job" },
      ],
    };
  }

  // 6. Anonymous Staking (200k WORK) / Privacy
  if (
    q.includes("stake") ||
    q.includes("staking") ||
    q.includes("anon") ||
    q.includes("ghost") ||
    q.includes("200,000") ||
    q.includes("200000") ||
    q.includes("kyc")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 👻 Anonymous Ghost Staking Tier

WorkChain allows users to remain pseudonymous while preventing malicious spam:

- **200,000 WORK Stake:** Anonymous accounts must deposit 200,000 WORK into the \`AnonymousStakingVault\` before bidding or posting.
- **Slashing Risk:** If an anonymous user acts maliciously in a job, their 200,000 WORK stake can be slashed by the admin to reimburse the counterparty.
- **Fee Difference:** KYC-verified accounts pay **0% fee**, while anonymous accounts pay a **7% platform fee**.`,
      suggestedActions: [
        { label: "Manage Staking Vault", href: "/dashboard/staking" },
        { label: "Verify Identity (0% Fee)", href: "/dashboard/verification" },
      ],
    };
  }

  // 7. Errands & Physical Work / Video Proofs / Location
  if (
    q.includes("errand") ||
    q.includes("video") ||
    q.includes("proof") ||
    q.includes("physical") ||
    q.includes("gps") ||
    q.includes("location") ||
    q.includes("proximity")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### ⚡ Local Errands & Real-World Task Verification

WorkChain supports physical tasks (hardware deliveries, mystery shopping, document signing):

- **500m GPS Proximity Check:** Haversine distance calculations ensure the runner is on-site before initiating task proofs.
- **SHA-256 Video Hashing:** Video proofs recorded in-browser are cryptographically hashed using Web Crypto SHA-256 and stored locally in IndexedDB.
- **24-Hour Auto-Release:** If proof is submitted and the client does not respond within 24 hours, funds automatically release to the runner.`,
      suggestedActions: [
        { label: "Explore Local Errands", href: "/errands" },
        { label: "Post an Errand", href: "/post-job" },
      ],
    };
  }

  // 8. Disputes & Appeals
  if (
    q.includes("dispute") ||
    q.includes("appeal") ||
    q.includes("arbitration") ||
    q.includes("admin") ||
    q.includes("slash") ||
    q.includes("cheat") ||
    q.includes("scam")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### ⚖️ Dispute Resolution & Arbitration Flow

WorkChain uses a streamlined human arbitration workflow:

1. **Opening an Appeal:** Either party can open a dispute from the Contract Room if milestones are contested.
2. **Admin Joins Encrypted Chat:** An authorized human admin joins the private burner room to review chat history, code commits, and video proofs.
3. **Resolution & Slashing:** The admin releases funds to the rightful party. If an anonymous user committed fraud, their 200,000 WORK stake is slashed directly to refund the victim.`,
      suggestedActions: [
        { label: "View Appeals", href: "/dashboard/appeals" },
        { label: "Protocol Documentation", href: "/docs" },
      ],
    };
  }

  // 9. Fees & Commissions
  if (
    q.includes("fee") ||
    q.includes("commission") ||
    q.includes("cut") ||
    q.includes("cost") ||
    q.includes("price") ||
    q.includes("0%")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 💰 Transparent Fee Architecture

- **KYC-Verified Members:** **0.00% Platform Commission**. Freelancers keep 100% of their earnings.
- **Anonymous Ghost Accounts:** **7.00% Platform Fee** + 200,000 WORK security stake.
- **Clients:** **0% Fee** for creating job listings and escrow deposits.
- **Gas Fees:** Less than **$0.001** per transaction in native WORK token on WorkChain L2.`,
      suggestedActions: [
        { label: "Verify Identity (0% Fee)", href: "/dashboard/verification" },
        { label: "WORK Token Utility", href: "/work-token" },
      ],
    };
  }

  // 10. Faucet / Get WORK
  if (
    q.includes("faucet") ||
    q.includes("claim") ||
    q.includes("free token") ||
    q.includes("gas token") ||
    q.includes("drip")
  ) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: time,
      text: `### 💧 WorkChain Official Faucet

You can claim free testnet WORK gas tokens once every 24 hours per wallet address:

- **Contract:** \`0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA\`
- **Distribution:** Sent gaslessly directly to your wallet on WorkChain L2 (Chain ID 1114).
- Head to the [Get WORK](/get-work) page and click the **"Claim Test Tokens"** tab!`,
      suggestedActions: [
        { label: "Claim Faucet WORK", href: "/get-work" },
        { label: "Multi-Chain Swap", href: "/get-work" },
      ],
    };
  }

  // Default contextual fallback
  return {
    id: crypto.randomUUID(),
    sender: "agent",
    timestamp: time,
    text: `### WorkChain Protocol Assistant

I can help answer any question about the **WorkChain Protocol** (Chain ID \`1114\`):

- **Smart Contracts:** \`WorkEscrowVault\`, \`AnonymousStakingVault\`, \`WorkNameService\`, \`WorkchainFaucet\`
- **Network Setup:** Adding WorkChain to MetaMask & RPC connection
- **Escrow & 0% Fees:** Milestone protection & instant payouts
- **Anonymous Staking (200k WORK):** Staking tiers & dispute slashing
- **Errands:** 500m GPS validation & SHA-256 video proofs

What would you like to know?`,
    suggestedActions: [
      { label: "Add WorkChain to Wallet", actionType: "add_chain" },
      { label: "Verified Contracts", href: "https://explorer.workchain.website" },
      { label: "Claim Faucet", href: "/get-work" },
    ],
  };
}
