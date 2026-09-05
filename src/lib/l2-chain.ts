import { createPublicClient, http, defineChain, formatEther, formatGwei, type Chain } from "viem";
import workTokenAsset from "@/assets/work-token-icon.png.asset.json";

/**
 * WorkChain L2 configuration.
 *
 * Testnet settles to Ethereum Sepolia. WORK is the native gas token, so this is a
 * custom-gas-token OP Stack deploy. Canonical parameter reference lives in
 * docs/CHAIN-PARAMETERS.md; UI-facing constants live in src/lib/chain-parameters.ts.
 */
const env = ((typeof import.meta !== "undefined" && (import.meta as any).env) ? (import.meta as any).env : (typeof process !== "undefined" ? process.env : {})) as Record<string, string | undefined>;

const L1_EXPLORERS: Record<number, string> = {
  1: "https://etherscan.io",
  11155111: "https://sepolia.etherscan.io",
  8453: "https://basescan.org",
};

const l1ChainId = Number(env["VITE_WORKCHAIN_L1_CHAIN_ID"] ?? 11155111);

export const L2 = {
  name: env["VITE_WORKCHAIN_NAME"] ?? "Workchain Testnet",
  shortName: "workchain",
  chainId: Number(env["VITE_WORKCHAIN_CHAIN_ID"] ?? 1114),
  rpcUrl: env["VITE_WORKCHAIN_RPC_URL"] ?? "https://rpc.workchain.website",
  wsUrl: env["VITE_WORKCHAIN_WS_URL"] ?? "",
  /** Default block explorer endpoint for Workchain L2 (Blockscout). */
  explorerUrl: env["VITE_WORKCHAIN_EXPLORER_URL"] ?? "https://explorer.workchain.website",
  /** WORK is the native gas token — PDF A 2.2, deliberate and final. */
  currency: { name: "WORK", symbol: "WORK", decimals: 18 },
  l1: {
    name: env["VITE_WORKCHAIN_L1_NAME"] ?? "Ethereum Sepolia",
    chainId: l1ChainId,
    explorerUrl: L1_EXPLORERS[l1ChainId] ?? "https://etherscan.io",
  },
  bridgeAddress: (env["VITE_WORKCHAIN_BRIDGE_ADDRESS"] ?? "") as `0x${string}` | "",
  /** 12h on testnet, 7 days on mainnet. */
  withdrawalDelayDays: l1ChainId === 1 ? 7 : 0.5,
  /** Centralized at launch, standard for all L2s including Base and Optimism. */
  sequencerModel: "Centralized (WorkChain team) — decentralization roadmap documented",
  isTestnet: l1ChainId !== 1,
} as const;

export const isBridgeConfigured = !!L2.bridgeAddress && L2.bridgeAddress.startsWith("0x");

/** True once a public explorer URL is configured. */
export const isExplorerConfigured = !!L2.explorerUrl;

/** True while .env still holds the pre-deployment placeholder hostnames. */
export const isUsingDefaultRpc =
  !L2.rpcUrl ||
  L2.rpcUrl === "https://rpc.workchain.network" ||
  L2.rpcUrl === "https://devnet-rpc.workchain.network";

export const workchain: Chain & { iconUrl?: string; iconBackground?: string } = defineChain({
  id: L2.chainId,
  name: L2.name,
  nativeCurrency: { ...L2.currency },
  rpcUrls: { default: { http: [L2.rpcUrl] } },
  iconUrl: workTokenAsset.url,
  iconBackground: "#000000",
  blockExplorers: {
    default: { name: "WorkChain Explorer", url: L2.explorerUrl },
  },
  testnet: true,
});

export const l2Client = createPublicClient({
  chain: workchain,
  pollingInterval: 1_000,
  transport: http(L2.rpcUrl, {
    timeout: 30_000,
    retryCount: 5,
    retryDelay: 1_000,
  }),
});

export type ChainStatus = {
  online: boolean;
  error?: string;
  chainId?: number;
  blockNumber?: bigint;
  gasPriceGwei?: string;
  latencyMs?: number;
  blockTimeSeconds?: number;
};

export async function getChainStatus(): Promise<ChainStatus> {
  const started = Date.now();
  try {
    const [chainId, block, gasPrice] = await Promise.all([
      l2Client.getChainId(),
      l2Client.getBlock({ blockTag: "latest" }),
      l2Client.getGasPrice().catch(() => 0n),
    ]);
    let blockTimeSeconds: number | undefined;
    if (block.number > 1n) {
      const prev = await l2Client.getBlock({ blockNumber: block.number - 1n }).catch(() => null);
      if (prev) blockTimeSeconds = Number(block.timestamp - prev.timestamp);
    }
    return {
      online: true,
      chainId,
      blockNumber: block.number,
      gasPriceGwei: formatGwei(gasPrice),
      latencyMs: Date.now() - started,
      blockTimeSeconds,
    };
  } catch (e: any) {
    return { online: false, error: e?.shortMessage ?? e?.message ?? "RPC unreachable", latencyMs: Date.now() - started };
  }
}

export type BlockSummary = {
  number: bigint;
  hash: string;
  timestamp: bigint;
  txCount: number;
  gasUsed: bigint;
  gasLimit: bigint;
  miner: string;
};

export async function getLatestBlocks(count = 10): Promise<BlockSummary[]> {
  const latest = await l2Client.getBlock({ blockTag: "latest" });
  const numbers: bigint[] = [];
  for (let i = 0; i < count; i++) {
    const n = latest.number - BigInt(i);
    if (n < 0n) break;
    numbers.push(n);
  }
  const blocks = await Promise.all(
    numbers.map((n) => (n === latest.number ? Promise.resolve(latest) : l2Client.getBlock({ blockNumber: n }))),
  );
  return blocks.map((b) => ({
    number: b.number,
    hash: b.hash ?? "",
    timestamp: b.timestamp,
    txCount: b.transactions.length,
    gasUsed: b.gasUsed,
    gasLimit: b.gasLimit,
    miner: b.miner,
  }));
}

export type SearchResult =
  | { kind: "block"; block: BlockSummary }
  | {
      kind: "tx";
      hash: string;
      from: string;
      to: string | null;
      valueEth: string;
      blockNumber: bigint | null;
      status?: string;
      input?: string;
      gasUsed?: string;
      decoded?: any;
    }
  | { kind: "address"; address: string; balanceEth: string; txCount: number }
  | { kind: "none" };

export async function explorerSearch(query: string): Promise<SearchResult> {
  const q = query.trim();
  if (!q) return { kind: "none" };

  if (/^\d+$/.test(q)) {
    const b = await l2Client.getBlock({ blockNumber: BigInt(q) });
    return {
      kind: "block",
      block: {
        number: b.number,
        hash: b.hash ?? "",
        timestamp: b.timestamp,
        txCount: b.transactions.length,
        gasUsed: b.gasUsed,
        gasLimit: b.gasLimit,
        miner: b.miner,
      },
    };
  }

  if (/^0x[0-9a-fA-F]{64}$/.test(q)) {
    const [tx, receipt, decoderModule] = await Promise.all([
      l2Client.getTransaction({ hash: q as `0x${string}` }),
      l2Client.getTransactionReceipt({ hash: q as `0x${string}` }).catch(() => null),
      import("./transaction-decoder"),
    ]);

    const decoded = decoderModule.decodeTransactionData({
      to: tx.to,
      data: tx.input,
      valueWei: tx.value,
    });

    return {
      kind: "tx",
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      valueEth: formatEther(tx.value),
      blockNumber: tx.blockNumber ?? null,
      status: receipt?.status === "success" ? "Success" : receipt?.status === "reverted" ? "Reverted" : "Pending",
      input: tx.input,
      gasUsed: receipt?.gasUsed ? receipt.gasUsed.toString() : undefined,
      decoded,
    };
  }

  if (/^0x[0-9a-fA-F]{40}$/.test(q)) {
    const [balance, txCount] = await Promise.all([
      l2Client.getBalance({ address: q as `0x${string}` }),
      l2Client.getTransactionCount({ address: q as `0x${string}` }),
    ]);
    return { kind: "address", address: q, balanceEth: formatEther(balance), txCount };
  }

  return { kind: "none" };
}

export async function addChainToWallet(): Promise<void> {
  const eth = (typeof window !== "undefined" ? (window as any).ethereum : undefined);
  if (!eth?.request) throw new Error("No injected wallet found. Open this page in a wallet browser or install MetaMask.");
  await eth.request({
    method: "wallet_addEthereumChain",
    params: [
      {
        chainId: `0x${L2.chainId.toString(16)}`,
        chainName: L2.name,
        nativeCurrency: L2.currency,
        rpcUrls: [L2.rpcUrl],
        ...(isExplorerConfigured ? { blockExplorerUrls: [L2.explorerUrl] } : {}),
      },
    ],
  });
}

export function relativeTime(timestampSeconds: bigint | number): string {
  const secs = Math.max(0, Math.floor(Date.now() / 1000) - Number(timestampSeconds));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

export function truncateHash(value: string, size = 6): string {
  if (!value) return "";
  return `${value.slice(0, size + 2)}…${value.slice(-size)}`;
}

/** Distinguishes "node is down" from "nothing deployed at this address". */
export class ContractUnavailableError extends Error {
  constructor(
    public kind: "rpc" | "not-deployed",
    message: string,
  ) {
    super(message);
    this.name = "ContractUnavailableError";
  }
}

/** Throws a typed error when the RPC is unreachable or the address holds no bytecode. */
export async function assertContractDeployed(address: `0x${string}`, label: string): Promise<void> {
  let code: string | undefined;
  try {
    code = await l2Client.getCode({ address });
  } catch (e: any) {
    throw new ContractUnavailableError(
      "rpc",
      `${L2.name} RPC at ${L2.rpcUrl} did not respond: ${e?.shortMessage ?? e?.message ?? "unknown error"}`,
    );
  }
  if (!code || code === "0x") {
    throw new ContractUnavailableError(
      "not-deployed",
      `${label} is not deployed at ${address} on ${L2.name} (chain ${L2.chainId}).`,
    );
  }
}

export function contractErrorKind(error: unknown): "rpc" | "not-deployed" | null {
  return error instanceof ContractUnavailableError ? error.kind : null;
}
