/**
 * WorkChain 24/7 AI Support & Protocol Knowledge Engine
 * High-performance contextual reasoning agent with full protocol, contract, and workflow knowledge.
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
    wsUrl: "wss://rpc.workchain.website",
    explorerUrl: "https://explorer.workchain.website",
    gasToken: "WORK (18 decimals, native layer 2 gas)",
    architecture: "OP Stack Layer 2 Rollup with sub-second block times and sub-cent gas fees.",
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
      name: "WorkNameService (WNS)",
      address: "0x7FB890779965F0131c31691060010A92492EC918",
      desc: "Sovereign on-chain username registry (.work domains) storing portable reviews and trust metrics.",
    },
    {
      name: "WorkchainFaucet",
      address: "0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA",
      desc: "Distributes gasless testnet WORK tokens every 24 hours per wallet.",
    },
  ],
  feeStructure: {
    kycVerified: "0.00% platform commission fee (Freelancer keeps 100% of earnings).",
    anonymous: "7.00% fee for Anonymous Ghost accounts, requiring 200,000 WORK stake.",
    clientFee: "0.00% fee for posting jobs and depositing escrow.",
  },
  disputes: {
    model: "Single-Tier Direct Human Admin Arbitration",
    rules: "When an appeal is opened, an authorized WorkChain admin joins the private encrypted chat, examines on-chain deliverables and cryptographic proofs, and resolves the escrow. If an anonymous user acts maliciously, the admin can slash their 200,000 WORK stake to reimburse the counterparty.",
  },
  errands: {
    model: "Geolocation & Video Proof Escrow",
    rules: "Local errands require 500m proximity range check, SHA-256 local encrypted video hashing stored in IndexedDB, and a 24-hour auto-release timer if the client does not respond.",
  },
  tokenomics: {
    totalSupply: "100 Billion WORK (Fixed, non-inflationary)",
    planningPrice: "$0.000000000000000001 (genesis planning baseline)",
    applicationBonds: "$0.10 to $5.00 USD equivalent in WORK tokens, with 30% burned permanently and 70% distributed to WORK stakers as real yield.",
  },
};

export const QUICK_STARTER_PROMPTS = [
  "How does WorkChain escrow work?",
  "How do I add WorkChain to MetaMask?",
  "What are the smart contract addresses?",
  "What is the Anonymous 200,000 WORK staking rule?",
  "How do video proofs work for physical errands?",
  "What is the platform fee for KYC vs Anonymous?",
  "How are dispute appeals handled?",
];

export function generateSupportAgentResponse(userQuery: string): SupportMessage {
  const q = userQuery.toLowerCase().trim();

  // 1. Contract Addresses / Explorer
  if (q.includes("contract") || q.includes("address") || q.includes("explorer") || q.includes("deployed")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 📜 Verified Smart Contracts on WorkChain (Chain ID 1114)
All core smart contracts are deployed and verified on the [WorkChain Blockscout Explorer](https://explorer.workchain.website):

1. **AnonymousStakingVault**: \`0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B\`
   - Enforces the 200,000 WORK Anonymous Ghost staking tier and dispute slashing mechanism.
2. **WorkEscrowVault**: \`0xC491d958332037BB792400c10A0CD5EDAAe18062\`
   - Handles milestone locks, multi-sig escrow protection, and 1-click payouts.
3. **WorkNameService (.work)**: \`0x7FB890779965F0131c31691060010A92492EC918\`
   - Decentralized identity and portable on-chain freelancer reputation.
4. **WorkchainFaucet**: \`0xC0fF4C28F4d29F556C1786b84A5f673254F96EeA\`
   - Gasless 24-hour drip for testnet WORK tokens.`,
      contractChips: WORKCHAIN_KNOWLEDGE_BASE.contracts,
      suggestedActions: [
        { label: "View Blockscout Explorer", href: "https://explorer.workchain.website" },
        { label: "Claim Faucet WORK", href: "/get-work" },
      ],
    };
  }

  // 2. MetaMask / RPC / Network Config
  if (q.includes("metamask") || q.includes("wallet") || q.includes("rpc") || q.includes("network") || q.includes("chain id") || q.includes("add chain")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 🌐 WorkChain Network Configuration
You can add WorkChain to MetaMask or any EVM wallet with 1-click or manually:

- **Network Name**: WorkChain Testnet
- **RPC URL**: \`https://rpc.workchain.website\`
- **Chain ID**: \`1114\` (\`0x45A\` in hexadecimal)
- **Currency Symbol**: \`WORK\` (18 decimals)
- **Block Explorer URL**: \`https://explorer.workchain.website\`

> **Tip:** You can click the **"Add to Wallet"** button below to auto-configure your wallet instantly!`,
      suggestedActions: [
        { label: "⚡ 1-Click Add to Wallet", actionType: "add_chain" },
        { label: "Open Network Status Page", href: "/chain" },
        { label: "Get Free WORK Gas", href: "/get-work" },
      ],
    };
  }

  // 3. Escrow & Payouts
  if (q.includes("escrow") || q.includes("payout") || q.includes("payment") || q.includes("fund") || q.includes("milestone") || q.includes("deposit")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 🛡️ Smart Escrow Protection
WorkChain replaces traditional payment delays with on-chain cryptographic escrow (\`WorkEscrowVault\`):

1. **Upfront Milestone Locking**: Before work begins, the client locks the full project budget (USDC or WORK) into the smart escrow contract.
2. **Delivery & Verification**: The freelancer completes the milestone deliverables and submits proof (code repository, files, or encrypted IRL video).
3. **Instant 1-Click Payout**: The client reviews and clicks "Approve". Funds transfer directly to the freelancer's wallet in under 1 second.
4. **No 14-Day Bank Delays**: Payouts are non-custodial and settle instantly on-chain.`,
      suggestedActions: [
        { label: "Browse Open Jobs", href: "/jobs" },
        { label: "Post a Job (0% Fee)", href: "/post-job" },
      ],
    };
  }

  // 4. Staking / Anonymous Ghost / 200,000 WORK
  if (q.includes("stake") || q.includes("staking") || q.includes("anon") || q.includes("ghost") || q.includes("200,000") || q.includes("200000")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 👻 Anonymous Ghost Staking Tier (200,000 WORK)
WorkChain supports full privacy and anonymity while ensuring marketplace security:

- **Anonymous Tier**: Freelancers and clients who choose not to undergo KYC verification must stake **200,000 WORK tokens** into the \`AnonymousStakingVault\`.
- **Slashing Risk**: If an anonymous user acts maliciously (e.g. non-delivery, fraudulent dispute, or scam), their 200,000 WORK stake can be slashed by protocol admin to reimburse the counterparty.
- **Platform Fee**: Anonymous transactions carry a 7% platform fee, whereas KYC-verified members enjoy **0% fee**.`,
      suggestedActions: [
        { label: "Manage Staking Vault", href: "/dashboard/staking" },
        { label: "Verify Identity (0% Fee)", href: "/dashboard/verification" },
      ],
    };
  }

  // 5. Errands & Physical Work / Video Proofs
  if (q.includes("errand") || q.includes("video") || q.includes("physical") || q.includes("gps") || q.includes("proximity") || q.includes("location")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### ⚡ Local Errands & Cryptographic Video Proofs
WorkChain enables real-world physical gigs (hardware delivery, mystery shopping, document signing, inspection):

- **Proximity Gate**: Uses Haversine distance calculations to ensure the runner is within **500 meters** of the task location.
- **SHA-256 Video Hashing**: Real-time video proof recorded on-device is cryptographically hashed with Web Crypto SHA-256 and stored in IndexedDB.
- **24-Hour Auto-Release**: If proof of delivery is submitted and the client fails to respond within 24 hours, the escrow auto-releases to the runner.`,
      suggestedActions: [
        { label: "Explore Local Errands", href: "/errands" },
        { label: "Post an Errand", href: "/post-job" },
      ],
    };
  }

  // 6. Fees & Commissions (0% vs 7%)
  if (q.includes("fee") || q.includes("commission") || q.includes("cut") || q.includes("percentage") || q.includes("cost")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 💰 Transparent Fee Structure
- **KYC-Verified Members**: **0.00% Platform Commission**. Freelancers keep 100% of their earned budget.
- **Anonymous Ghost Accounts**: **7.00% Fee** (reflecting anti-abuse escrow risk management) + 200,000 WORK security stake.
- **Clients**: **0% Fee** for creating job posts and escrow funding.
- **Gas Fees**: Less than **$0.001** per transaction paid in native WORK token on WorkChain L2.`,
      suggestedActions: [
        { label: "Start Verification", href: "/dashboard/verification" },
        { label: "View WORK Tokenomics", href: "/work-token" },
      ],
    };
  }

  // 7. Dispute Resolution / Appeals
  if (q.includes("dispute") || q.includes("appeal") || q.includes("arbitration") || q.includes("admin") || q.includes("slash")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### ⚖️ Dispute & Appeal Resolution
WorkChain uses a streamlined human arbitration workflow:

1. **Opening an Appeal**: Either party can click "Open Dispute Appeal" from the Contract Room if terms are violated.
2. **Admin Joins Encrypted Chat**: A designated protocol human admin is granted access to the burner chat room.
3. **Evidence Review**: The admin reviews milestone terms, code repos, files, and video proofs.
4. **Resolution & Slashing**: The admin resolves escrow payouts. In cases of malicious behavior by an anonymous user, the admin can slash their 200,000 WORK stake directly to refund the victim.`,
      suggestedActions: [
        { label: "View Appeals Dashboard", href: "/dashboard/appeals" },
        { label: "Read Docs", href: "/docs" },
      ],
    };
  }

  // 8. Faucet & Claiming WORK
  if (q.includes("faucet") || q.includes("claim") || q.includes("free") || q.includes("gas") || q.includes("testnet token")) {
    return {
      id: crypto.randomUUID(),
      sender: "agent",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: `### 💧 WorkChain Official Faucet
- You can claim **free testnet WORK gas tokens** once every 24 hours per wallet address.
- Claims are distributed gaslessly directly to your address on WorkChain L2 (Chain ID 1114).
- Head to the [Get WORK](/get-work) page and click the **"Claim Test Tokens"** tab to drip tokens immediately!`,
      suggestedActions: [
        { label: "Claim Faucet WORK", href: "/get-work" },
        { label: "Multi-Chain Swap", href: "/get-work" },
      ],
    };
  }

  // Default fallback answer for generic queries
  return {
    id: crypto.randomUUID(),
    sender: "agent",
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    text: `### WorkChain AI Protocol Assistant
I am your 24/7 technical and protocol assistant for **WorkChain L2** (Chain ID \`1114\`).

Here are the key areas I can assist you with:
- **Smart Contracts & Verification**: Verified addresses on Blockscout for \`WorkEscrowVault\`, \`AnonymousStakingVault\`, \`WorkNameService\`, and \`WorkchainFaucet\`.
- **Wallet & Network Connection**: Adding WorkChain to MetaMask, RPC parameters, and latency.
- **Escrow & 0% Fees**: Milestone protection, 0% fees for verified users, and instant payouts.
- **Anonymous Staking (200k WORK)**: Privacy staking mechanics and dispute slashing.
- **Errands & Video Proofs**: 500m GPS bounds and on-device SHA-256 video proof records.

What specific topic would you like to explore?`,
    suggestedActions: [
      { label: "Smart Contracts", href: "https://explorer.workchain.website" },
      { label: "Add WorkChain to Wallet", actionType: "add_chain" },
      { label: "Claim Faucet WORK", href: "/get-work" },
      { label: "Browse Jobs", href: "/jobs" },
    ],
  };
}
