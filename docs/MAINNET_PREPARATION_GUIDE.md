# 🚀 WorkChain Mainnet Preparation & Deployment Guide

This document is the official engineering runbook for transitioning **WorkChain** from Ethereum Sepolia Testnet to **Ethereum Mainnet** (or Base L1 settlement).

---

## 🏛️ 1. Architecture Overview & Prerequisites

WorkChain operates as an **Optimism OP Stack Rollup** with a **Custom Gas Token (`WORK`)**.

```mermaid
flowchart LR
    subgraph Ethereum L1 [Ethereum Mainnet / Base L1]
        L1_Bridge[L1StandardBridgeProxy]
        Portal[OptimismPortalProxy]
        SysConfig[SystemConfigProxy]
        Dispute[DisputeGameFactory]
        MultiSig[Gnosis Safe 3-of-5 Council]
    end

    subgraph WorkChain L2 [WorkChain Mainnet (Chain ID: TBD)]
        Sequencer[op-geth + op-node]
        WNS[WNS .work Registry]
        Escrow[WorkEscrowFactory]
        DC[Distribution Contract (DC)]
        NFT[QuestBadgeFactory]
    end

    MultiSig -->|Admin / Upgrade Owner| SysConfig
    MultiSig -->|Emergency Pause| Portal
    Sequencer -->|Batch Submit EIP-4844| Ethereum L1
```

---

## 📋 2. Comprehensive Mainnet Checklist

### Phase 1: Smart Contracts & Security Multi-Sig (L1)
- [ ] **Deploy Gnosis Safe Multi-Sig Council**:
  * Recommended: **3-of-5** or **4-of-7** hardware wallet signers (Ledger / Trezor / Safe CLI).
  * Safe address will own all L1 proxy admins, `SystemConfig`, and `OptimismPortal`.
- [ ] **Deploy Mainnet WORK Token (ERC-20 on L1)**:
  * 18 decimals, fixed total supply cap (e.g. 1,000,000,000 WORK).
  * Verified on Etherscan.
- [ ] **Deploy OP Stack L1 Contracts**:
  * `AddressManager`
  * `L1CrossDomainMessengerProxy`
  * `L1StandardBridgeProxy`
  * `OptimismPortalProxy`
  * `SystemConfigProxy`
  * `L1ERC721BridgeProxy`
  * `DisputeGameFactoryProxy`

### Phase 2: Production Node & Rollup Infrastructure
- [ ] **Sequencer Node Hardware**:
  * 16 vCPU, 64 GB RAM, 2 TB Enterprise NVMe SSD (e.g. AWS `c6i.4xlarge` or Bare-Metal OVH/Hetzner).
- [ ] **Services Orchestration**:
  * `op-geth`: Execution engine.
  * `op-node`: Consensus client connected to Ethereum Mainnet L1 execution/beacon RPC.
  * `op-batcher`: Submits compressed transaction batches using **EIP-4844 Data Blobs** to minimize L1 DA fees.
  * `op-proposer`: Posts state output roots to the L1 `DisputeGameFactory` on a deterministic interval (e.g., every 1 hour).
- [ ] **7-Day Mainnet Finality Window**:
  * Configure `DISPUTE_GAME_FINALITY_DELAY_SECONDS = 604800` (7 days) for canonical fault-proof security.

### Phase 3: Core L2 Smart Contracts Deployment
- [ ] **Deploy Sovereign WNS (.work Domain Registry)**.
- [ ] **Deploy Distribution Contract (DC)**:
  * Pre-funded with initial ecosystem rewards & staker allocations.
- [ ] **Deploy WorkEscrowFactory**:
  * Multi-asset settlement support (Native WORK + Mainnet USDC/USDT).
- [ ] **Deploy QuestBadgeFactory (ERC-721)**.

### Phase 4: Oracles, Liquidity & Indexing
- [ ] **Chainlink / Pyth Price Feed Integration**:
  * Feed oracle address into `apply-fees.ts` for dynamic USD-bounded proposal bonds ($0.01 - $5.00).
- [ ] **Liquidity Seeding**:
  * Seed decentralized exchange liquidity on Ethereum Mainnet / Base (Uniswap v3 `WORK/USDC` and `WORK/ETH` pairs).
- [ ] **Production Explorer & Indexer**:
  * Deploy **Blockscout** or **Otterscan** instance with high-performance Postgres backend.
  * Launch dedicated Cloudflare-protected RPC endpoint (`https://rpc.workchain.network`).

---

## 🔐 3. Environment Variables for Mainnet

```ini
# Production Network Parameters
VITE_WORKCHAIN_NAME="WorkChain Mainnet"
VITE_WORKCHAIN_CHAIN_ID=1114
VITE_WORKCHAIN_RPC_URL="https://rpc.workchain.network"
VITE_WORKCHAIN_EXPLORER_URL="https://explorer.workchain.network"

# Settlement Layer (Ethereum L1)
VITE_WORKCHAIN_L1_NAME="Ethereum Mainnet"
VITE_WORKCHAIN_L1_CHAIN_ID=1

# Canonical Mainnet Contract Addresses
VITE_WNS_ADDRESS="0x..."
VITE_DISTRIBUTION_CONTRACT_ADDRESS="0x..."
VITE_WORK_ESCROW_FACTORY_ADDRESS="0x..."
VITE_QUEST_BADGE_FACTORY_ADDRESS="0x..."
VITE_WORKCHAIN_BRIDGE_ADDRESS="0x..."
```

---

## 🛠️ 4. Rollout Protocol (Zero-Downtime Launch Plan)

1. **Dry-Run on Sepolia Testnet**: Final contract state validation.
2. **L1 Genesis Output Generation**: Generate `genesis.json` and `rollup.json` with mainnet parameters.
3. **Sequencer Boot & P2P Mesh**: Start `op-geth` and `op-node` genesis sequencer.
4. **Deploy L2 Smart Contracts**: Execute Foundry deployment scripts via hardware multi-sig.
5. **DNS & Global SSL Switch**: Point `app.workchain.network` to the production edge worker.
6. **Public Announcement & Ecosystem Genesis**: Open WNS sovereign domain minting and genesis quests.
