import { decodeFunctionData, formatEther, type Address, type Hex } from "viem";

const FAUCET_ADDRESS = "0xc0ff4c28f4d29f556c1786b84A5f673254F96EeA";
const WNS_ADDRESS = "0x7fb890779965f0131c31691060010a92492ec918";

const FAUCET_ABI = [
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "claimTo",
    stateMutability: "nonpayable",
    inputs: [{ name: "recipient", type: "address" }],
    outputs: [],
  },
  {
    type: "function",
    name: "setPaused",
    stateMutability: "nonpayable",
    inputs: [{ name: "shouldPause", type: "bool" }],
    outputs: [],
  },
] as const;

const WNS_ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "payable",
    inputs: [
      { name: "name", type: "string" },
      { name: "owner", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "registerWithConfig",
    stateMutability: "payable",
    inputs: [
      { name: "name", type: "string" },
      { name: "owner", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "renew",
    stateMutability: "payable",
    inputs: [{ name: "name", type: "string" }],
    outputs: [],
  },
] as const;

// Generic ERC-20 ABI for transfers and approvals
export const ERC20_ABI = [
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "transferFrom",
    stateMutability: "nonpayable",
    inputs: [
      { name: "sender", type: "address" },
      { name: "recipient", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

// Escrow & Milestone Marketplace ABI
export const ESCROW_ABI = [
  {
    type: "function",
    name: "fundEscrow",
    stateMutability: "payable",
    inputs: [
      { name: "jobId", type: "bytes32" },
      { name: "freelancer", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "releaseEscrow",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "bytes32" },
      { name: "milestoneId", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "refundEscrow",
    stateMutability: "nonpayable",
    inputs: [{ name: "jobId", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "openAppeal",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "bytes32" },
      { name: "reason", type: "string" },
    ],
    outputs: [],
  },
] as const;

// Staking ABI
export const STAKING_ABI = [
  {
    type: "function",
    name: "stake",
    stateMutability: "payable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "unstake",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "claimRewards",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export type DecodedTransaction = {
  type: string;
  action: string;
  category: "faucet" | "domain" | "escrow" | "staking" | "transfer" | "contract_call" | "native_transfer";
  badgeColor: string;
  description: string;
  functionName?: string;
  args?: Record<string, any>;
  targetContract?: string;
};

/**
 * Automatically decodes transaction input calldata into a human-readable action.
 */
export function decodeTransactionData({
  to,
  data,
  valueWei = 0n,
}: {
  to?: string | null;
  data?: Hex | string;
  valueWei?: bigint;
}): DecodedTransaction {
  const normalizedTo = to ? to.toLowerCase() : "";
  const hexData = (data && data.startsWith("0x") ? data : "0x") as Hex;

  // 1. Simple Native Transfer (No contract calldata)
  if (!hexData || hexData === "0x" || hexData.length <= 2) {
    if (valueWei > 0n) {
      return {
        type: "Native WORK Transfer",
        action: `Sent ${formatEther(valueWei)} WORK`,
        category: "native_transfer",
        badgeColor: "bg-primary/10 text-primary border-primary/20",
        description: `Direct native WORK transfer of ${formatEther(valueWei)} WORK to ${to || "unknown"}`,
      };
    }
    return {
      type: "Empty Call",
      action: "0 WORK Transfer",
      category: "native_transfer",
      badgeColor: "bg-muted text-muted-foreground border-border",
      description: "Direct interaction with no value and no calldata",
    };
  }

  // 2. Faucet Contract Interactions
  if (normalizedTo === FAUCET_ADDRESS.toLowerCase() || hexData.startsWith("0x4e71d92d") || hexData.startsWith("0x78bd2a43")) {
    try {
      const decoded = decodeFunctionData({ abi: FAUCET_ABI, data: hexData });
      if (decoded.functionName === "claim") {
        return {
          type: "Faucet Claim",
          action: "Claim 0.1 WORK (Test Tokens)",
          category: "faucet",
          badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
          description: "Claimed daily 0.1 testnet WORK tokens from WorkChain official faucet",
          functionName: decoded.functionName,
          args: {},
          targetContract: "WorkChain Official Faucet",
        };
      }
      if (decoded.functionName === "claimTo") {
        const recipient = (decoded.args as any)[0];
        return {
          type: "Relayed Faucet Drip",
          action: `Drip 0.1 WORK to ${recipient.slice(0, 6)}...${recipient.slice(-4)}`,
          category: "faucet",
          badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
          description: `Gasless relayer dispensed 0.1 WORK to ${recipient}`,
          functionName: decoded.functionName,
          args: { recipient },
          targetContract: "WorkChain Official Faucet",
        };
      }
      if (decoded.functionName === "setPaused") {
        return {
          type: "Admin Faucet Config",
          action: (decoded.args as any)[0] ? "Pause Faucet" : "Resume Faucet",
          category: "faucet",
          badgeColor: "bg-amber-500/10 text-amber-600 border-amber-500/20",
          description: `Admin updated Faucet pause status`,
          functionName: decoded.functionName,
        };
      }
    } catch {}
  }

  // 3. WNS Domain & Name Service Interactions
  if (normalizedTo === WNS_ADDRESS.toLowerCase() || hexData.startsWith("0xf77c4791") || hexData.startsWith("0x73a1e944")) {
    try {
      const decoded = decodeFunctionData({ abi: WNS_ABI, data: hexData });
      if (decoded.functionName === "register" || decoded.functionName === "registerWithConfig") {
        const name = (decoded.args as any)[0];
        return {
          type: "Domain Registration (.work)",
          action: `Register "${name}.work"`,
          category: "domain",
          badgeColor: "bg-purple-500/10 text-purple-600 border-purple-500/20",
          description: `Registered sovereign .work web3 username: ${name}.work`,
          functionName: decoded.functionName,
          args: { name: `${name}.work`, owner: (decoded.args as any)[1] },
          targetContract: "WorkChain Name Service (WNS)",
        };
      }
      if (decoded.functionName === "renew") {
        const name = (decoded.args as any)[0];
        return {
          type: "Domain Renewal",
          action: `Renew "${name}.work"`,
          category: "domain",
          badgeColor: "bg-purple-500/10 text-purple-600 border-purple-500/20",
          description: `Renewed sovereign username: ${name}.work`,
          functionName: decoded.functionName,
          args: { name: `${name}.work` },
          targetContract: "WorkChain Name Service (WNS)",
        };
      }
    } catch {}
  }

  // 4. Staking Pool Interactions
  try {
    const decoded = decodeFunctionData({ abi: STAKING_ABI, data: hexData });
    if (decoded.functionName === "stake") {
      const amount = (decoded.args as any)[0];
      return {
        type: "Stake WORK Tokens",
        action: `Stake ${formatEther(amount || valueWei)} WORK`,
        category: "staking",
        badgeColor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        description: `Staked WORK in governance and fee redistribution pool`,
        functionName: decoded.functionName,
        args: { amount: formatEther(amount || valueWei) },
      };
    }
    if (decoded.functionName === "unstake") {
      const amount = (decoded.args as any)[0];
      return {
        type: "Unstake WORK Tokens",
        action: `Unstake ${formatEther(amount)} WORK`,
        category: "staking",
        badgeColor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        description: `Unstaked WORK from the staking rewards contract`,
        functionName: decoded.functionName,
        args: { amount: formatEther(amount) },
      };
    }
    if (decoded.functionName === "claimRewards") {
      return {
        type: "Claim Staking Rewards",
        action: "Claim Accumulated Rewards",
        category: "staking",
        badgeColor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        description: "Claimed accumulated staking yields and application bond shares",
        functionName: decoded.functionName,
      };
    }
  } catch {}

  // 5. Escrow & Milestone Interactions
  try {
    const decoded = decodeFunctionData({ abi: ESCROW_ABI, data: hexData });
    if (decoded.functionName === "fundEscrow") {
      return {
        type: "Fund Job Escrow",
        action: "Lock Funds in Smart Vault",
        category: "escrow",
        badgeColor: "bg-amber-500/10 text-amber-600 border-amber-500/20",
        description: "Client locked milestone payment into on-chain protected escrow vault",
        functionName: decoded.functionName,
        args: { freelancer: (decoded.args as any)[1], amount: (decoded.args as any)[2]?.toString() },
      };
    }
    if (decoded.functionName === "releaseEscrow") {
      return {
        type: "Release Escrow Payment",
        action: "Release Milestone Funds",
        category: "escrow",
        badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
        description: "Milestone payment approved and released directly to freelancer",
        functionName: decoded.functionName,
      };
    }
    if (decoded.functionName === "openAppeal") {
      return {
        type: "Open Dispute Appeal",
        action: "Initiate Arbitration",
        category: "escrow",
        badgeColor: "bg-destructive/10 text-destructive border-destructive/20",
        description: "Submitted milestone deliverable for decentralized reviewer arbitration",
        functionName: decoded.functionName,
      };
    }
  } catch {}

  // 6. Generic ERC-20 Interactions
  try {
    const decoded = decodeFunctionData({ abi: ERC20_ABI, data: hexData });
    if (decoded.functionName === "transfer") {
      const recipient = (decoded.args as any)[0];
      const amount = (decoded.args as any)[1];
      return {
        type: "Token Transfer (ERC-20)",
        action: `Transfer to ${recipient.slice(0, 6)}...${recipient.slice(-4)}`,
        category: "transfer",
        badgeColor: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
        description: `Transferred tokens to ${recipient}`,
        functionName: decoded.functionName,
        args: { recipient, amount: amount.toString() },
      };
    }
    if (decoded.functionName === "approve") {
      const spender = (decoded.args as any)[0];
      return {
        type: "Token Approval (ERC-20)",
        action: `Approve Spender ${spender.slice(0, 6)}...${spender.slice(-4)}`,
        category: "transfer",
        badgeColor: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
        description: `Approved smart contract ${spender} to spend tokens`,
        functionName: decoded.functionName,
        args: { spender },
      };
    }
  } catch {}

  // 7. Fallback Generic Contract Call
  const selector = hexData.slice(0, 10);
  return {
    type: "Contract Interaction",
    action: `Call Method [${selector}]`,
    category: "contract_call",
    badgeColor: "bg-muted text-foreground border-border",
    description: `Smart contract execution on ${to || "unknown contract"} (Selector: ${selector})`,
    args: { selector },
  };
}
