# WorkChain Chain Parameters

Single source of truth for the WorkChain L2 deployment and WORK token launch.

Every row is tagged:

- `[PDF §x]` — fixed by the WorkChain master document. Do not change without changing the doc.
- `[open]` — not specified by the document. Our decision, changeable.

---

## 1. Stack and network identity

| Parameter | Value | Source |
|---|---|---|
| Rollup type | Optimistic, OP Stack | `[PDF §2.1]` |
| Settlement layer | Ethereum L1 | `[PDF §2.1]` |
| Block explorer | Blockscout | `[PDF §2.1]` |
| RPC topology | Self-hosted node + Alchemy/equivalent for redundancy | `[PDF §2.1]` |
| Sequencer at launch | Centralized, operated by the WorkChain team | `[PDF §2.1]` |
| Sequencer roadmap | Phased decentralization: shared sequencer set or PoS rotation | `[PDF §2.1]` |
| Canonical bridge role | Moves WORK for gas only — user funds never leave their settlement chain | `[PDF §2.1, §3.1]` |
| Network name (testnet) | Workchain Testnet | `[LIVE]` |
| L2 chain ID | **1114** | `[LIVE]` |
| Public RPC | https://rpc.workchain.website | `[LIVE]` |
| Block explorer URL | not published yet | `[open]` |
| Mainnet chain ID (reserved) | 1115 | `[open]` |
| Testnet L1 | Ethereum Sepolia, chain ID 11155111 | `[open]` |
| Mainnet L1 | Ethereum, chain ID 1 | `[PDF §2.1]` |

Chain ID 1114 is live at https://rpc.workchain.website with WORK as the native gas token (18 decimals, no token-contract address). Register it on chainlist next.

## 2. Native gas token

WORK is the native gas token. There is no ETH abstraction and no paymaster layer masking it — every transaction, user-signed or backend-relayed, is metered and paid in WORK. `[PDF §2.2]`

Deployment consequences:

- This is a **custom gas token** OP Stack deploy, not a stock one.
- WORK must exist as an ERC-20 on L1 **before** chain genesis and be registered as the gas-paying token in the deploy intent.
- The platform must hold a WORK treasury reserve to cover gas for all backend-relayed actions (submissions, release attestations, reputation writes). `[PDF §2.2]`
- Fee targeting should aim at a stable USD-equivalent cost per action, not a fixed raw WORK amount. `[PDF §2.2]`
- Once the sequencer decentralizes, validator rewards are WORK-denominated. `[PDF §2.2]`

## 3. Consensus and execution parameters `[open]`

The master document does not specify these. OP Stack defaults unless noted.

| Parameter | Value |
|---|---|
| L2 block time | 2s |
| Gas limit | 30,000,000 |
| EIP-1559 elasticity multiplier | 6 |
| EIP-1559 base fee max change denominator | 250 |
| Sequencer window | 3600 L1 blocks (~12h) |
| Channel timeout | 300 |
| Max sequencer drift | 600s |
| Data availability | Blobs (EIP-4844), calldata fallback |
| Batch submission target | ~5 min, max 1500 L1 blocks |
| Proposal interval | 1800 L2 blocks |
| Withdrawal challenge period | 12h (testnet) / 7 days (mainnet) |
| Finalization | Ethereum L1 finality via OP Stack fault proofs |

## 4. RPC architecture `[PDF §2.1 topology, endpoints open]`

```text
                 app / users
                      |
        https://rpc.workchain.network        public read + write, rate limited
                      |
              proxy / load balancer
             /                      \
      op-geth replica          op-geth sequencer   (private, never public)
             |                        |
       op-node replica           op-node sequencer
                                      |
                          op-batcher  -> Sepolia (blobs)
                          op-proposer -> L2OutputOracle
```

Endpoints to provision:

| Endpoint | Purpose |
|---|---|
| `rpc.workchain.network` | public JSON-RPC (replica-backed) |
| `ws.workchain.network` | public websocket subscriptions |
| `explorer.workchain.network` | Blockscout |
| Alchemy/equivalent | redundancy per `[PDF §2.1]` |

The sequencer RPC is never exposed publicly.

## 5. Deployment accounts `[open]`

Six distinct keys. Never reuse one across roles.

| Role | Purpose | Sepolia funding | Alert threshold |
|---|---|---|---|
| Deployer | one-time L1 contract deployment | 1.0 ETH | — |
| Admin / ProxyAdmin owner | upgrades — 2-of-3 Safe | 0 | — |
| Sequencer | signs L2 blocks | 0 | — |
| Batcher | posts batches to L1 | 2.0 ETH | < 0.5 ETH |
| Proposer | posts output roots | 1.0 ETH | < 0.25 ETH |
| Challenger | disputes invalid outputs | 0.5 ETH | < 0.1 ETH |

Plus a **WORK gas treasury** account holding the initial WORK reserve for backend-relayed gas. `[PDF §2.2]`

## 6. Cross-chain settlement `[PDF §3]`

Escrow is deployed natively on five chains from one audited, version-controlled codebase — never five independently evolving deployments.

| Chain | Role |
|---|---|
| Ethereum | settlement escrow |
| Base | settlement escrow |
| BNB Chain | settlement escrow |
| Avalanche | settlement escrow |
| Solana | settlement escrow |

WorkChain holds coordination logic only (attestations, approvals, dispute state) and instructs settlement escrows via a dedicated cross-chain messaging protocol — not a swap/bridge aggregator.

## 7. WORK token

| Parameter | Value | Source |
|---|---|---|
| Symbol / decimals | WORK / 18 | `[open]` |
| Total supply | **100,000,000,000 WORK (final)** | `[PDF §7.3]` |
| Planning price | $0.002 | `[PDF §7.3]` |
| Implied FDV | ~$200M | `[PDF §7.3]` |
| Application bond range | $0.01–$5.00 USD-equivalent, client-set, oracle-converted | `[PDF §7.2]` |
| Bond refundability | Non-refundable regardless of outcome | `[PDF §7.2]` |
| Bond split | 50% burned / 50% redistributed to WORK stakers | `[PDF §7.2, §7.4]` |
| Free-mode job posting | Flat WORK fee per listing (amount TBD) | `[PDF §7.9]` |
| Relayed-gas fee recycling | Hybrid burn / treasury split | `[PDF §7.4 — open]` |

### Staking tiers `[PDF §7.8]`

| Stake | Unlocks |
|---|---|
| 1,000 WORK | KYC fast-track + verified badge on profile |
| 2,000 WORK | WORK Refund — bond still applies in full, but the staker's personal share of the burned portion is credited back. Not a waiver. |
| 3,000 WORK | Premium mode for organisations and freelancers |

### Allocation and vesting `[PDF §7.7 ranges; point values open]`

| Line | PDF range | Chosen | Tokens | Vesting |
|---|---|---|---|---|
| Community — Staking rewards | 18–22% | 20% | 20,000,000,000 | emitted as staking yield |
| Community — Chain Hub quest rewards | 8–10% | 9% | 9,000,000,000 | emitted against quest catalog |
| Community — Ecosystem / grants | 8–10% | 9% | 9,000,000,000 | emitted over time |
| Team | 15–20% | 17% | 17,000,000,000 | 4-year vest, 1-year cliff |
| Investors | 15–20% | 17% | 17,000,000,000 | 4-year vest, 1-year cliff |
| Treasury / Foundation | 10–15% | 13% | 13,000,000,000 | multi-year release |
| Public sale / initial liquidity | 5–10% | 8% | 8,000,000,000 | at or near TGE |
| Reserve buffer | — | 7% | 7,000,000,000 | unallocated |

Total: 100%. Every named line sits inside its PDF range; the 7% buffer absorbs the slack rather than pushing any line out of range.

Vesting discipline matters more than the launch price. Avoid large short-cliff unlocks landing near public trading. `[PDF §7.7]`

### Acquisition `[PDF §7.5–§7.6]`

Genesis acquisition is a **treasury-controlled cross-chain sale**, not an AMM: users pay USDC/ETH/SOL/AVAX on their chain of choice and the contract releases WORK to their WorkChain address at a protocol-set price. Do not market this as decentralized liquidity. Phase 2 migrates to a real DEX with floating price.

## 8. Known divergences in the current app

These are code-level mismatches against the document, tracked here until fixed:

1. Application bonds are a flat 5 WORK with refundable tiers. Should be client-set within $0.01–$5.00 USD-equivalent, always non-refundable, 50/50 burn/staker split.
2. A separate flat 0.25 WORK "gas" line is charged at the app layer. Gas should be native metering.
3. Settlement wiring covers Ethereum and Base only. BNB Chain, Avalanche, and Solana are missing.
4. Free-mode job posting fee is not implemented.
