# Workchain Runtime Inventory

Last verified: 2026-08-20. Re-run the commands in the validation section before treating this as current production state.

## Current Runtime

| Area | Verified state | Action |
| --- | --- | --- |
| Host | Oracle Linux VM at `150.230.31.238` | Keep as a non-production testnet node until hardened. |
| Chain | Workchain, chain ID `1114`, CGT enabled | Chain was advancing after the approved reset. |
| Execution | `op-geth` container | Pin image digest; state lives at `/var/oled/workchain/data/op-geth-data`. |
| Rollup node | `op-node` container | Pin image digest; sequencer is enabled. |
| Compose | `/var/oled/workchain/docker-compose.yml` | Source of truth; store an encrypted off-VM copy. |
| Docker storage | `/var/oled/docker` | Separate volume with substantial capacity. |
| Active state volume | `/var/oled` | 12 GB free (22% used) when last checked; keep all chain data here. |
| Root volume | `/` | 4.8 GB free (84% used) after safe cache/image cleanup; do not place chain data here. |
| Public RPC | `https://rpc.workchain.website` via Cloudflare Tunnel | Live JSON-RPC endpoint; add rate limits, monitoring, and an authenticated operator endpoint before mainnet. |
| RPC origin | Geth HTTP/WS bound to `127.0.0.1` | Kept private; Cloudflare Tunnel is the only public ingress. |
| Engine API | Internal Docker network only | Never publish port `8551`. |
| L1 execution RPC | PublicNode Sepolia | Replace with a paid/reliable endpoint and failover endpoint. |
| L1 beacon API | PublicNode Sepolia beacon | Replace with a reliable primary and failover endpoint. |
| Batch submission | `op-batcher` running | Monitor L1 receipts and operator balance. |
| Proposer | `op-proposer` running | Monitor proposal submission and operator balance. |
| Challenger | Intentionally stopped | Requires a recorded compatible cannon prestate/configuration. |
| Monitoring / alerts | Not deployed | Required before mainnet. |
| Backups | Daily R2 configuration backup enabled | Manual upload succeeded; retain credentials only on the VM and test a restore. |
| Public ingress | `cloudflared` systemd service | Four healthy tunnel connections registered on 2026-08-20. |

## Contract Inventory

| Contract | Address |
| --- | --- |
| Work ERC-20 on Sepolia | `0x7FB890779965F0131c31691060010A92492EC918` |
| Workchain L1 SystemConfig | `0xd2d32c8c88e1bc7307df164b5a9f6ca19fde4282` |
| Workchain L1 OptimismPortal | `0x5a301bfd8cb368dd303a2f2f939e891b0dbda949` |
| Workchain L1 StandardBridge | `0xbcf8ff6563fbc851c96ad7aa5570151de8bf898a` |
| WNS `.work` registry on Workchain | `0x7FB890779965F0131c31691060010A92492EC918` |
| Workchain Testnet Faucet | `0x31f0098b91C0BcE03c2E34F85470192982118807` |
| NativeAssetLiquidity predeploy | `0x4200000000000000000000000000000000000029` |

## CGT State

- Total native genesis supply: `100,000,000,000 WORK`.
- The controller/admin wallet is `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`.
- On 2026-08-20, the LiquidityController minted the remaining `99,999,999,000 WORK` to that wallet in transaction `0xfb2a5e19bb13fa7ec1d59b76d98c1890c1f7db86e57a3b7a6a622032efe415ce`.
- `NativeAssetLiquidity` (`0x4200000000000000000000000000000000000029`) is now empty. The admin balance is `99,999,999,999.999999792240554014 WORK`; the small remainder is L2 gas consumed by the authorization and mint transactions.
- The same EOA currently owns core roles and WNS. This is testnet-only; replace with separate keys and a Safe before mainnet.

## Faucet State

- Contract `0x31f0098b91C0BcE03c2E34F85470192982118807` holds `10,000 WORK` and is owned by the controller/admin wallet.
- Drip policy: `0.1 WORK` per recipient address per `86,400` seconds.
- Deployment transaction: `0xe9419bb2169c9be39968c8d0caa9f8fc30aa683839ce828808d0af25490ef501`; funding transaction: `0x881d92c03318e3b2b2f1bc9d4558c9e547c10b3c546940154a06800a3a112ca5`.
- Direct claimants need native WORK for gas. A public faucet UI requires a protected relayer using `claimTo(recipient)` for first-time wallets.

## Required Fixes

### P0 — Do before public users

1. Configure primary and failover paid Sepolia execution and beacon RPCs. Public RPC receipt failures previously stalled sequencing.
2. Create separate hot keys for sequencer, batcher, proposer, challenger, and WNS operations.
3. Move all ownership roles to a multisig Safe; remove the private key from the VM after migration.
4. Deploy and run batcher, proposer, and challenger with pinned compatible releases.
5. Add automated encrypted off-VM backups for Geth data, Compose configuration, genesis/rollup files, and deployment state.
6. Monitor block progress, safe/finalized lag, disk, container restarts, L1 RPC error rate, and batcher/proposer balances.

### P1 — Do before mainnet

1. Replace the single VM with separate execution/sequencer, batcher, and monitoring hosts.
2. Put public RPC behind HTTPS, authentication, rate limiting, DDoS protection, and logs; keep Engine API private.
3. Pin an OP Stack release matrix across contracts, `op-node`, execution client, batcher, proposer, and challenger. Never use `latest`.
4. Create a tested incident runbook: RPC outage, disk pressure, container failure, bad upgrade, key compromise, and restore.
5. Establish CGT economics: L1 WORK supply, audited application bridge/release policy, mint limits, fee pricing, and treasury policy.
6. Audit WNS and add label normalization, resolver interfaces, reserved names, renewal grace/premium rules, and Safe governance.

## Validation Commands

Run from the VM:

```bash
sudo docker ps
cast chain-id --rpc-url http://127.0.0.1:8545
cast block-number --rpc-url http://127.0.0.1:8545
sleep 10
cast block-number --rpc-url http://127.0.0.1:8545
curl -s -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","method":"optimism_syncStatus","params":[],"id":1}' \
  http://127.0.0.1:8547
df -h / /var/oled
sudo docker compose -f /var/oled/workchain/docker-compose.yml config
```

## Secrets

- Do not print, copy into chat, or commit any private key.
- The current controller/deployer key is on the VM under `/home/opc/workchain/.secrets/`.
- For mainnet, use a hardware-backed or managed key system and retain only narrowly scoped hot keys on hosts.
