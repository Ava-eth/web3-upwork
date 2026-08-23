# Workchain Operator Handoff

## Verified deployment

- **Environment:** Ethereum Sepolia settlement layer
- **Workchain ID:** `1114` (`0x45a`)
- **L2 native gas asset:** WORK (Custom Gas Token v2)
- **Genesis native liquidity:** `100,000,000,000 WORK`
- **L1 WORK ERC-20:** `0x7FB890779965F0131c31691060010A92492EC918`
- **Deployment directory:** `/home/opc/workchain/workchain-cgt-100b`
- **Deployment tool:** official `op-deployer v0.7.1` release binary

### Sepolia L1 contracts

| Contract | Address |
|---|---|
| SystemConfig | `0xd2d32c8c88e1bc7307df164b5a9f6ca19fde4282` |
| OptimismPortal | `0x5a301bfd8cb368dd303a2f2f939e891b0dbda949` |
| L1StandardBridge | `0xbcf8ff6563fbc851c96ad7aa5570151de8bf898a` |
| L1CrossDomainMessenger | `0xce9049088b3dff3b2ab5b2ed19d0e6f1b67d8dae` |
| DisputeGameFactory | `0x699dd853f862f4dc9aaf9a57f1b38844bba5dfa1` |

`SystemConfig.isCustomGasToken()` returned `true` on Sepolia.

## Current health — 2026-08-20 08:07 UTC

The L2 execution RPC responds locally on `http://127.0.0.1:8545` and reports chain ID `1114`, but the chain is **not healthy for users**:

- Latest L2 block: `11,682`, timestamp `2026-08-20 07:28:28 UTC`.
- The height did not advance during the liveness probe.
- `op-node` still follows L1, but the unsafe L2 head is approximately one hour behind.
- No `op-batcher`, `op-proposer`, or `op-challenger` process/container is running.
- The L2 RPC is bound on the VM, but the public-IP probe timed out; it is not currently a usable public endpoint.

## Immediate recovery order

1. **Do not expose the engine API.** Remove public host publishing for port `8551`; it must be private to the `op-node` network.
2. **Replace the public L1 provider.** The logs show repeated receipt failures from `ethereum-sepolia-rpc.publicnode.com` (`block not found` and `0 receipts but expected ...`). Use a paid/reliable Sepolia execution RPC with archive receipts plus a reliable beacon endpoint.
3. **Move the bind-mounted runtime directory off `/`.** Both containers mount `/home/opc/workchain/workchain-cgt-100b` as `/workspace`; therefore the active `op-geth-data` still uses the root filesystem. Root has about 3.2 GiB free and Geth warns that it will shut down below 2 GiB. Move runtime data to `/var/oled` or enlarge the boot volume before restarting.
4. **Pin versions and use a persisted Compose file.** Current images are `:latest`, there is no discovered Compose file, and both containers have `restart=no`. Recreate the stack from version-pinned configuration with `restart: unless-stopped`.
5. **Restart and verify sequencing.** After the new L1 endpoints and data path are in place, restart `op-geth`, then `op-node`. Confirm L2 block height advances for at least five minutes.
6. **Add the batcher.** Until a batcher publishes frames to the L1 inbox, unsafe L2 blocks do not become safe/finalized.
7. **Add proposer and challenger.** Run them with dedicated keys and documented game/proposal configuration; do not reuse the sequencer/deployer hot key.

## Runtime inventory

| Component | Observed state | Required action |
|---|---|---|
| `op-geth` | Running; state on `/var/oled` | Keep Engine API private; monitor storage and restart count |
| `op-node` | Running; sequencer enabled; restarted after a stall | Use reliable primary/failover L1 endpoints; alert on block lag |
| `op-batcher` | Running | Monitor its L1 balance and submitted transaction receipts |
| `op-proposer` | Running | Monitor proposal submission and L1 balance |
| `op-challenger` | Deliberately stopped | Enable only after recording compatible cannon prestate/configuration |
| Monitoring/alerts | Missing | Add uptime, L1 balance, disk, block-lag, and error alerts |
| Backups | Daily R2 configuration backup enabled | Keep the R2 key restricted to this bucket and perform a restore test |

## Key and role separation

All roles currently point to one EOA: `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`.

That is acceptable only for a short-lived test environment. Before public use or mainnet:

- Move proxy-admin/system-config ownership to a Safe multisig.
- Use separate hot keys for sequencer, batcher, proposer, and challenger.
- Keep deployer/admin signing material outside the VM where possible; use a secret manager or HSM for production.
- Record a key-rotation and incident-revocation procedure.

## Required configuration and backups

## Native WORK allocation

The full mintable native WORK supply was released to the testnet controller/admin wallet `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432` on 2026-08-20. The release was executed through `LiquidityController` and confirmed in L2 transaction `0xfb2a5e19bb13fa7ec1d59b76d98c1890c1f7db86e57a3b7a6a622032efe415ce`.

`NativeAssetLiquidity` is now zero. The admin balance is fractionally below `100,000,000,000 WORK` only because that same native balance paid L2 gas for the two required administration transactions. Do not re-fund or withdraw from the liquidity predeploy without a documented issuance policy.

Keep an encrypted off-VM copy of these deployment records:

- `/home/opc/workchain/workchain-cgt-100b/intent.toml`
- `/home/opc/workchain/workchain-cgt-100b/state.json`
- `/home/opc/workchain/workchain-cgt-100b/superchain.json`
- `/home/opc/workchain/workchain-cgt-100b/implementations.json`
- `/home/opc/workchain/workchain-cgt-100b/genesis.json`
- `/home/opc/workchain/workchain-cgt-100b/rollup.json`

Do **not** store private keys in these backups. Keep a separate secure inventory for keys and external provider credentials.

### Backup status — 2026-08-20

The VM runs a daily R2 backup service for configuration, deployment state, and WNS sources. A manual upload completed successfully and the `workchain-backup.timer` is enabled. After any credential rotation, confirm the key has **Object Read & Write** permission for bucket `workchain`, then test the service:

```bash
sudo systemctl start workchain-backup.service
sudo systemctl enable --now workchain-backup.timer
sudo systemctl status workchain-backup.service --no-pager
```

The active Geth state is at `/var/oled/workchain/data/op-geth-data` on the dedicated volume. Do not delete, move, or archive it while containers are running. It requires a coordinated stopped-node snapshot and a tested restore procedure.

## Routine operational checks

Public application RPC: `https://rpc.workchain.website`.

```bash
curl -sS https://rpc.workchain.website \
  -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'
```

Run these from the VM:

```bash
# L2 height and chain ID
curl -sS -X POST http://127.0.0.1:8545 \
  -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'

curl -sS -X POST http://127.0.0.1:8545 \
  -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'

# OP-node safe/unsafe/finalized state
sudo docker exec workchain-op-node sh -lc \
  'wget -qO- --header="Content-Type: application/json" \
  --post-data="{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"optimism_syncStatus\",\"params\":[]}" \
  http://127.0.0.1:8547'

# Runtime and storage
sudo docker ps
df -h / /var/oled
sudo docker logs --tail 100 workchain-op-node
sudo docker logs --tail 100 workchain-op-geth
```

Alert when:

- L2 block timestamp is more than 60 seconds old.
- Unsafe-to-safe L2 gap grows unexpectedly.
- Batcher/proposer/challenger exits or fails to submit L1 transactions.
- The relevant L1 operator balance is low.
- Root filesystem reaches 80% or the execution data volume reaches 70%.
- L1 receipt, blob, or beacon requests fail repeatedly.

## WORK token and bridge model

The L2 genesis allocates native WORK liquidity. The Sepolia L1 ERC-20 remains a separate asset until a bridge is deployed and operated.

For a redeemable/mainnet-ready model:

1. Mint/allocate the intended L1 WORK supply.
2. Lock L1 WORK in an audited bridge/custody contract.
3. Authorize only that bridge to mint/burn the L2 native WORK liquidity.
4. Test deposits, withdrawals, rate limits, pausing, and liquidity exhaustion.
5. Audit the bridge and the full key/upgrade path before public launch.

The current L1 token deployment has 100 million WORK, while the L2 genesis uses 100 billion WORK. Do not represent the L2 supply as 1:1 redeemable until the additional L1 collateral and bridge controls exist.

## Mainnet gate

Do not treat this deployment as mainnet-ready until all of the following are complete:

- Version-pinned and reproducible infrastructure-as-code.
- Dedicated reliable execution and beacon RPC providers with failover.
- Two or more independently hosted sequencer/replica paths, plus tested backups.
- Batcher, proposer, challenger, monitoring, alerting, and incident runbooks.
- Private engine API, restricted firewall/security-list rules, TLS/public RPC proxy, and DDoS/rate-limit controls.
- Safe-controlled admin roles, separated operator keys, and documented rotations.
- Audited L1 WORK collateral bridge and tokenomics.
- External security review of L1 contracts, bridge, deployment configuration, and operational security.
# User-Ready Testnet Gate — 2026-08-20

**Status: not ready for external users.** The L2 RPC is stalled at block `14088` and the previously reported WNS deployment is absent from canonical state. Do not publish contract addresses or accept user transactions until the following gates are complete.

1. Run a version-compatible `op-batcher` with a dedicated, funded L1 batcher key; wait until unsafe L2 blocks are posted to Sepolia and independently derive on a second node.
2. Replace the PublicNode execution and beacon endpoints with reliable primary and failover providers. The current public endpoint has previously returned incomplete receipt data and sequencing has stalled again.
3. Run `op-proposer` and a compatible challenger/fault-proof service using dedicated L1 keys.
4. Stand up a second read-only replica and confirm it derives the same safe L2 head from L1 batches.
5. Deploy WNS again only after blocks are batched and survive a full sequencer restart; then verify its code from both RPC nodes.
6. Expose a public RPC only through TLS, rate limiting, request-size/method restrictions, and monitoring. Keep the Engine API private.
7. Create daily encrypted backups and test a restore to a separate host before onboarding users.

**Testnet key policy:** the existing controller key is intentionally shared across roles by approval. Replace it with separate operational keys and Safe-controlled ownership before mainnet; do not carry this testnet setup forward.

## Testnet Services Update — 2026-08-20

- `op-batcher` is deployed and correctly reads the unsafe L2 chain. It is waiting to submit its first catch-up channel because the shared testnet key has `0.014099225502290700 Sepolia ETH`; the current batch needs up to `0.0159742902 Sepolia ETH`. Fund `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432` with at least `0.05 Sepolia ETH` to provide headroom for batches and proposals.
- `op-proposer` is deployed and healthy. It submitted and confirmed permissioned dispute-game proposal transaction `0x35e34afa743039f6fb4bae99e18a8fb1a2abeb2195b557a113166d8c452b4d65` on Sepolia.
- `op-challenger` configuration is staged but intentionally stopped instead of crash-looping. It requires the exact Cannon absolute prestate artifact (or a trusted prestate URL) that matches the permissioned game implementation before it can run safely.
- WNS is canonically deployed at `0x7FB890779965F0131c31691060010A92492EC918`. Deployment transaction: `0xd2aab122345cf57634906d683647f818183e6b3d2babec6b267a32fbbde0cb1d`. Its L2 block was included in confirmed Sepolia batch `0xf220cb3c71e6e2b60eaba01599a93965f80207a405e6c92b980a64bcb617852c` and its code/owner persisted through an `op-node` restart.

## UI and Public RPC Package

- Frontend-ready network metadata, compiled ABIs, monitoring guidance, and a TLS RPC reverse-proxy template are in `C:\Users\Avalo\Documents\Codex\2026-08-19\ca\outputs\ui-integration`.
- Use `workchain.testnet.json` for chain ID `1114` and native WORK currency configuration.
- `abi/Work.json` and `abi/WorkNameService.json` are exported compiled ABIs. WNS remains address-unset in the network config until canonical redeployment.
- Publish RPC at a dedicated hostname such as `https://rpc.testnet.YOUR_DOMAIN`; the exact DNS, Caddy, and mainnet-hardening steps are in `ui-integration/README.md`.

# Recovery update — 2026-08-20

- Geth state now runs from `/var/oled/workchain/data/op-geth-data`; the root filesystem no longer hosts the active database.
- Runtime configuration is persisted at `/var/oled/workchain/docker-compose.yml`, uses the observed image digests, restricts RPC to loopback, and restarts with `unless-stopped`.
- Workchain resumed block production after the restart.
- The L2 was reset with approval to correct CGT bootstrap funding. The previous state is retained at `/var/oled/workchain/backups/seed-reset-20260820T083320Z`.
- Exactly `1,000 WORK` was moved in genesis from `NativeAssetLiquidity` (`0x4200000000000000000000000000000000000029`) to the liquidity-controller owner `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`; total genesis supply remains 100B WORK.
- The WNS `.work` registry is deployed at `0x7FB890779965F0131c31691060010A92492EC918` on Workchain (`chainId` `1114`), transaction `0x4fe4a4960cfaff6f1637f1cf3e4db9d5fc15c2484053456b5072dddfc1e1a28e`.
- WNS owner and treasury are `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`; registration price is `1 WORK/year`.
- The WNS source is available at `C:\Users\Avalo\Documents\Codex\2026-08-19\ca\outputs\wns` locally and `/home/opc/rollup/wns` on the VM.

Note: key this info for me here. (do not touch)
key: cfat_f92vsRmtY0XJ6xLHq4NkP4dlyXpcEQsNKwwThszw774ed4a9
Access key: 2ee0e68457b16264ffea56cb65c782b9
secret access key: c8425be90de7828449688b82cb2e5e63876da04c484d3debf2a2047ccaf69f35
s3 api endpoint: [https://b13e54958a67b147dadabc86de6b6361.r2.cloudflarestorage.com](https://b13e54958a67b147dadabc86de6b6361.r2.cloudflarestorage.com)
