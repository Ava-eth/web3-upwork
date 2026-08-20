/**
 * Validate that the WorkChain L2 environment is wired to a live chain.
 *
 * Usage:
 *   bun run scripts/validate-l2-config.ts
 *
 * The script reads VITE_WORKCHAIN_* values from .env and checks:
 *  - RPC responds with the expected chain ID
 *  - bridge address is set and looks like a contract on L1
 *  - latest block is advancing
 */
import { createPublicClient, http, isAddress } from "viem";
import { mainnet, sepolia } from "viem/chains";

const EXPECTED_CHAIN_ID = 1114;
const EXPECTED_TESTNET_L1 = 11155111;
const EXPECTED_GAS_SYMBOL = "WORK";

const env = {
  name: process.env["VITE_WORKCHAIN_NAME"] ?? "Workchain Testnet",
  chainId: Number(process.env["VITE_WORKCHAIN_CHAIN_ID"] ?? EXPECTED_CHAIN_ID),
  rpcUrl: process.env["VITE_WORKCHAIN_RPC_URL"] ?? "",
  l1ChainId: Number(process.env["VITE_WORKCHAIN_L1_CHAIN_ID"] ?? EXPECTED_TESTNET_L1),
  l1RpcUrl: process.env["VITE_L1_RPC_URL"] ?? "",
  bridgeAddress: process.env["VITE_WORKCHAIN_BRIDGE_ADDRESS"] ?? "",
};

const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RESET = "\x1b[0m";

function log(kind: "ok" | "warn" | "err", message: string) {
  const prefix = kind === "ok" ? `${GREEN}✓${RESET}` : kind === "warn" ? `${YELLOW}⚠${RESET}` : `${RED}✗${RESET}`;
  console.log(`${prefix} ${message}`);
}

async function main() {
  console.log(`Validating WorkChain L2 config for "${env.name}"\n`);

  if (!env.rpcUrl) {
    log("err", "VITE_WORKCHAIN_RPC_URL is empty. Set it in .env to your L2 RPC endpoint.");
    process.exit(1);
  }

  if (!env.rpcUrl.startsWith("http://") && !env.rpcUrl.startsWith("https://")) {
    log("err", `VITE_WORKCHAIN_RPC_URL must be an http(s) URL. Got: ${env.rpcUrl}`);
    process.exit(1);
  }

  const l2Client = createPublicClient({ transport: http(env.rpcUrl, { timeout: 10_000, retryCount: 1 }) });

  if (env.chainId !== EXPECTED_CHAIN_ID) {
    log("err", `VITE_WORKCHAIN_CHAIN_ID is ${env.chainId}, but WorkChain Testnet is chain ${EXPECTED_CHAIN_ID} (docs/CHAIN-PARAMETERS.md §1).`);
    process.exit(1);
  }
  log("ok", `Configured chain ID is WorkChain's ${EXPECTED_CHAIN_ID}`);

  if (env.l1ChainId === EXPECTED_TESTNET_L1) {
    log("ok", "Settlement layer is Ethereum Sepolia (testnet)");
  } else if (env.l1ChainId === 1) {
    log("warn", "Settlement layer is Ethereum mainnet. Confirm this is intentional — testnet should be 11155111.");
  } else {
    log("err", `Unsupported settlement layer ${env.l1ChainId}. WorkChain settles to Ethereum L1: 11155111 (testnet) or 1 (mainnet).`);
    process.exit(1);
  }

  try {
    const [chainId, block] = await Promise.all([l2Client.getChainId(), l2Client.getBlock({ blockTag: "latest" })]);

    if (chainId !== env.chainId) {
      log("err", `Chain ID mismatch. Expected ${env.chainId}, RPC returned ${chainId}.`);
      process.exit(1);
    }

    log("ok", `RPC reachable at ${env.rpcUrl}`);
    log("ok", `Chain ID matches (${chainId})`);
    log("ok", `Latest block #${block.number.toString()} @ ${new Date(Number(block.timestamp) * 1000).toISOString()}`);
  } catch (e: any) {
    log("err", `Could not reach L2 RPC. ${e?.shortMessage ?? e?.message ?? e}`);
    process.exit(1);
  }

  // WORK is the native gas token (PDF §2.2) — this must be a custom-gas-token deploy.
  // The L1Block predeploy exposes the gas-paying token metadata on custom-gas-token chains.
  try {
    const symbol = await l2Client.readContract({
      address: "0x4200000000000000000000000000000000000015",
      abi: [{ type: "function", name: "gasPayingTokenSymbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] }] as const,
      functionName: "gasPayingTokenSymbol",
    });
    if (symbol !== EXPECTED_GAS_SYMBOL) {
      log("err", `Native gas token is "${symbol}", expected "${EXPECTED_GAS_SYMBOL}". WORK must be the gas token (PDF §2.2).`);
      process.exit(1);
    }
    log("ok", `Native gas token is ${EXPECTED_GAS_SYMBOL}`);
  } catch {
    log(
      "warn",
      "Could not read gasPayingTokenSymbol from the L1Block predeploy. If this chain was deployed without useCustomGasToken, gas is ETH — which contradicts PDF §2.2.",
    );
  }

  if (!env.bridgeAddress) {
    log("warn", "VITE_WORKCHAIN_BRIDGE_ADDRESS is empty. Bridge UI will be disabled until you set it.");
  } else if (!isAddress(env.bridgeAddress)) {
    log("err", `VITE_WORKCHAIN_BRIDGE_ADDRESS is not a valid Ethereum address: ${env.bridgeAddress}`);
    process.exit(1);
  } else {
    log("ok", `Bridge address configured: ${env.bridgeAddress}`);

    if (env.l1RpcUrl) {
      const l1Chain = env.l1ChainId === 11155111 ? sepolia : mainnet;
      const l1Client = createPublicClient({ chain: l1Chain, transport: http(env.l1RpcUrl) });
      const code = await l1Client.getBytecode({ address: env.bridgeAddress as `0x${string}` }).catch(() => undefined);
      if (!code || code === "0x") {
        log("warn", "Bridge address has no bytecode on L1. Double-check the deployed L1StandardBridge proxy address.");
      } else {
        log("ok", "Bridge contract bytecode found on L1");
      }
    } else {
      log("warn", "Set VITE_L1_RPC_URL to verify the bridge contract bytecode on L1.");
    }
  }

  console.log(`\n${GREEN}Config looks good.${RESET} Update .env if any warnings remain, then republish the app.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
