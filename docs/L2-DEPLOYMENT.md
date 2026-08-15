# WorkChain L2 Deployment Guide

This document explains how to deploy the WorkChain OP Stack L2 and wire it into the frontend.

## What you are deploying

WorkChain is an OP Stack rollup. That means:

- **L1 (settlement layer):** Ethereum mainnet or Sepolia.
- **L2 (WorkChain):** Runs `op-geth` for execution and `op-node` for rollup consensus.
- **Bridge:** Canonical OP Stack bridge (`L1StandardBridge` / `L2StandardBridge`) lets users move ETH between L1 and L2.
- **Sequencer:** A single ordered node that builds L2 blocks and posts batches to L1.

## Before you start

Decide which L1 to settle on:

| Target | L1 chain ID | Cost | Use case |
|--------|------------|------|----------|
| Production mainnet | `1` | Real ETH | Live WorkChain network |
| Public testnet | `11155111` (Sepolia) | Free faucet ETH | Team and community testing |

You selected **mainnet** during planning. If you intended a free public testnet, switch to **Sepolia** in the steps below.

## Hardware & accounts

- A Linux server or cloud VM with:
  - 8+ CPU cores
  - 32 GB RAM
  - 1 TB NVMe SSD
  - Reliable internet and a static IP or domain
- A deployer wallet funded with:
  - Mainnet: ~0.5–2 ETH for contract deployment + ongoing sequencer batch/proposal fees.
  - Sepolia: Free ETH from a faucet.
- An L1 RPC endpoint. You can use:
  - Mainnet: Alchemy, Infura, QuickNode, or your own node.
  - Sepolia: Alchemy/Infura Sepolia endpoint.

## Step 1 — Install tooling

Install on the deployer machine:

```bash
# Go (required to build op-node / op-geth)
brew install go   # macOS
sudo apt install golang-go   # Ubuntu

# Foundry (forge / cast)
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Node.js 20+
# Docker (recommended for running nodes)
```

## Step 2 — Get the OP Stack binaries

Option A — build from source:

```bash
git clone https://github.com/ethereum-optimism/optimism.git
cd optimism
git checkout v1.9.5   # use a stable, recent tag
make op-node op-batcher op-proposer op-deployer
```

Option B — download release binaries from the [Optimism releases page](https://github.com/ethereum-optimism/optimism/releases).

Make sure `op-node`, `op-geth`, `op-batcher`, `op-proposer`, and `op-deployer` are all the same version.

## Step 3 — Build op-geth

```bash
git clone https://github.com/ethereum-optimism/op-geth.git
cd op-geth
git checkout v1.101500.0   # match the OP Stack version you chose
make geth
```

## Step 4 — Create the deployment config

Create a file named `workchain-deploy-config.json`:

```json
{
  "l1ChainID": 1,
  "l2ChainID": 8853,
  "l1BlockTime": 12,
  "l2BlockTime": 2,
  "maxSequencerDrift": 600,
  "sequencerWindowSize": 3600,
  "channelTimeout": 300,
  "p2pSequencerAddress": "0x...",
  "batchInboxAddress": "0x...",
  "batchSenderAddress": "0x...",
  "l2OutputOracleProposer": "0x...",
  "l2OutputOracleChallenger": "0x...",
  "finalizationPeriodSeconds": 604800,
  "proxyAdminOwner": "0x...",
  "systemConfigOwner": "0x...",
  "governanceTokenOwner": "0x...",
  "eip1559Denominator": 50,
  "eip1559Elasticity": 10,
  "l2GenesisRegolithTimeOffset": "0x0",
  "l2GenesisEcotoneTimeOffset": "0x0",
  "l2GenesisFjordTimeOffset": "0x0"
}
```

Replace every `0x...` with addresses you control:

- `p2pSequencerAddress` — the sequencer's p2p identity.
- `batchSenderAddress` — the address that submits transaction batches to L1.
- `l2OutputOracleProposer` — the address that posts L2 output roots to L1.
- `l2OutputOracleChallenger` — an address that can challenge invalid output roots.
- `proxyAdminOwner` / `systemConfigOwner` / `governanceTokenOwner` — your admin multisig or deployer.

If you are using **Sepolia**, set `l1ChainID` to `11155111`.

## Step 5 — Deploy L1 contracts

```bash
op-deployer apply \
  --l1-rpc-url https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY \
  --private-key 0xYOUR_DEPLOYER_PRIVATE_KEY \
  --deployment-config workchain-deploy-config.json \
  --outfile workchain-deployment.json
```

For Sepolia:

```bash
op-deployer apply \
  --l1-rpc-url https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY \
  --private-key 0xYOUR_DEPLOYER_PRIVATE_KEY \
  --deployment-config workchain-deploy-config.json \
  --outfile workchain-deployment.json
```

Save `workchain-deployment.json`. It contains:

- `L1StandardBridge`
- `OptimismPortal`
- `L2OutputOracle` or `DisputeGameFactory`
- `SystemConfig`
- `ProxyAdmin`

You will need `L1StandardBridge` for the frontend.

## Step 6 — Generate the L2 genesis

```bash
op-deployer genesis l2 \
  --deployment-config workchain-deploy-config.json \
  --deployment workchain-deployment.json \
  --outfile workchain-genesis.json

op-deployer rollup \
  --deployment-config workchain-deploy-config.json \
  --deployment workchain-deployment.json \
  --outfile workchain-rollup.json
```

## Step 7 — Initialize op-geth

```bash
./build/bin/geth init \
  --datadir=/var/lib/workchain/op-geth \
  workchain-genesis.json
```

## Step 8 — Run the L2 infrastructure

You need four processes running continuously:

### 8a. op-geth (execution client)

```bash
./build/bin/geth \
  --datadir=/var/lib/workchain/op-geth \
  --http \
  --http.addr=0.0.0.0 \
  --http.port=8545 \
  --http.api=eth,net,engine,admin \
  --http.vhosts='*' \
  --http.corsdomain='*' \
  --authrpc.addr=localhost \
  --authrpc.port=8551 \
  --authrpc.jwtsecret=/var/lib/workchain/jwt.hex \
  --rollup.sequencerhttp=http://localhost:8545 \
  --nodiscover \
  --maxpeers=0 \
  --networkid=8853
```

### 8b. op-node (consensus / rollup client)

```bash
./op-node \
  --l1=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY \
  --l2=http://localhost:8551 \
  --l2.jwt-secret=/var/lib/workchain/jwt.hex \
  --network=workchain-rollup.json \
  --rpc.addr=0.0.0.0 \
  --rpc.port=9545 \
  --p2p.listen.ip=0.0.0.0 \
  --p2p.listen.tcp=9003 \
  --p2p.listen.udp=9003 \
  --sequencer.enabled \
  --sequencer.l1-confs=4 \
  --verifier.l1-confs=4
```

### 8c. op-batcher (posts L2 batches to L1)

```bash
./op-batcher \
  --l1-eth-rpc=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY \
  --l2-eth-rpc=http://localhost:8545 \
  --rollup-rpc=http://localhost:9545 \
  --poll-interval=1s \
  --sub-safety-margin=6 \
  --num-confirmations=1 \
  --safe-abort-nonce-too-low-count=3 \
  --wait-node-sync \
  --private-key=0xBATCHER_PRIVATE_KEY \
  --data-availability-type=calldata
```

### 8d. op-proposer (posts output roots to L1)

```bash
./op-proposer \
  --l1-eth-rpc=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY \
  --rollup-rpc=http://localhost:9545 \
  --l2oo-address=0xL2OutputOracle_FROM_DEPLOYMENT \
  --poll-interval=12s \
  --private-key=0xPROPOSER_PRIVATE_KEY
```

## Step 9 — Expose a public RPC

Put an HTTPS reverse proxy in front of `op-geth` port `8545`. For example with Caddy:

```
devnet-rpc.workchain.network {
    reverse_proxy localhost:8545
}
```

Or use a Cloudflare tunnel if you do not have a domain yet.

## Step 10 — Verify the chain

From any machine:

```bash
cast chain-id --rpc-url https://devnet-rpc.workchain.network
# should print 8853

cast block-number --rpc-url https://devnet-rpc.workchain.network
# should print a number that increases every few seconds
```

Send a test transaction and confirm it lands in a block.

## Step 11 — Wire the app

Open `.env` in the WorkChain project and replace the placeholder values:

```bash
VITE_WORKCHAIN_NAME="WorkChain"
VITE_WORKCHAIN_CHAIN_ID="8853"
VITE_WORKCHAIN_RPC_URL="https://devnet-rpc.workchain.network"
VITE_WORKCHAIN_WS_URL="wss://devnet-rpc.workchain.network"
VITE_WORKCHAIN_EXPLORER_URL="https://devnet-explorer.workchain.network"
VITE_WORKCHAIN_L1_NAME="Ethereum"
VITE_WORKCHAIN_L1_CHAIN_ID="1"
VITE_WORKCHAIN_BRIDGE_ADDRESS="0x...L1StandardBridge..."
```

For Sepolia:

```bash
VITE_WORKCHAIN_L1_NAME="Sepolia"
VITE_WORKCHAIN_L1_CHAIN_ID="11155111"
```

Then run the validation script:

```bash
bun run scripts/validate-l2-config.ts
```

It should report the chain as online and the bridge as configured.

## Step 12 — Publish the frontend

After the `.env` values are updated, republish the WorkChain app so the `/chain` pages read live data.

In the Lovable editor, click **Publish → Update**.

## Optional next steps

- **Block explorer:** Deploy [Blockscout](https://github.com/blockscout/blockscout) and set `VITE_WORKCHAIN_EXPLORER_URL`.
- **WORK token on L2:** Deploy the WORK ERC-20 on L2 and update the staking/marketplace contracts to use it.
- **Fault proofs:** Enable `op-challenger` once you move to a production dispute game.
- **Monitoring:** Set up Prometheus/Grafana for sequencer health, L1 batch costs, and RPC latency.

## Troubleshooting

### `op-deployer` fails with "insufficient funds"
Your deployer wallet needs more ETH on L1. Mainnet deployment costs ~0.3–0.8 ETH in gas; Sepolia is free but faucets are rate-limited.

### `op-node` cannot sync L1
Check your L1 RPC supports `eth_getBlockByNumber` and is not rate-limiting you. OP Stack nodes are heavy RPC consumers.

### RPC reachable but `/chain` shows offline
Make sure `VITE_WORKCHAIN_RPC_URL` starts with `https://` and CORS is allowed. The app calls the RPC directly from the browser.

### Bridge transactions fail
`VITE_WORKCHAIN_BRIDGE_ADDRESS` must be the `L1StandardBridge` proxy address from `workchain-deployment.json`, not the implementation address.
