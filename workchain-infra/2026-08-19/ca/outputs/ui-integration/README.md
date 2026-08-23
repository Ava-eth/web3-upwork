# Workchain UI Integration

## Sources of truth

- Network metadata: `workchain.testnet.json`
- Work ERC-20 ABI: `abi/Work.json`
- WNS ABI: `abi/WorkNameService.json`
- L1 SystemConfig read ABI: `abi/SystemConfig.json`

The Work token ABI was exported from the deployed Foundry artifact. WNS is
canonically deployed at `0x7FB890779965F0131c31691060010A92492EC918` on
Workchain testnet and was verified after inclusion in a confirmed L1 batch and
an `op-node` restart.

## Frontend chain object

Use `workchain.testnet.json` directly with a viem/wagmi chain definition. Keep
the public RPC URL as configuration, not a hard-coded source value.

```ts
import chain from "./workchain.testnet.json";

export const workchainTestnet = {
  id: chain.id,
  name: chain.name,
  nativeCurrency: chain.nativeCurrency,
  rpcUrls: chain.rpcUrls,
};
```

## Monitoring calls

Your UI does not need a contract ABI for core node health:

```ts
const latest = await publicClient.getBlockNumber();
const gasPrice = await publicClient.getGasPrice();
const workBalance = await publicClient.getBalance({ address: account });
```

Use the operator-only rollup RPC (`optimism_syncStatus`) server-side, never in
the browser. It reports unsafe, safe, finalized L2 heads and L1 origin. An API
route on your website should poll it and expose a sanitized health result.

For WNS, use `labelhash`, `recordOf`, `register`, `renew`, and `setResolver`
from `abi/WorkNameService.json` after canonical deployment.

## Ready-to-use RPC URL

### Recommended testnet approach

1. Buy or use a domain you control, for example `workchain.example`.
2. Create an `A` record: `rpc.testnet.workchain.example` -> `150.230.31.238`.
3. Keep Oracle Cloud security rules and host firewall open only for TCP `80`
   and `443`; never expose `8551`.
4. Install Caddy on the VM and replace `rpc.testnet.YOUR_DOMAIN` in
   `Caddyfile.example` with your hostname.
5. Run Caddy; it obtains TLS automatically and proxies HTTPS JSON-RPC to
   loopback-only Geth at `127.0.0.1:8545`.
6. Verify with:

```bash
curl -s https://rpc.testnet.YOUR_DOMAIN \
  -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}'
```

The resulting `https://rpc.testnet.YOUR_DOMAIN` is the URL for wallets and the
website. You do not host RPC code inside the Workchain website; the site uses
the URL as a remote JSON-RPC endpoint.

### Alternative

Cloudflare Tunnel can publish the loopback RPC without opening inbound `80/443`,
but it requires your Cloudflare account and a tunnel token. It is often the
easiest option for a testnet if your domain is already on Cloudflare.

## Mainnet rules

- Use at least two independent RPC providers and two self-hosted read replicas.
- Put a CDN/WAF and application-level JSON-RPC method allowlist/rate limit in
  front of public RPC. Caddy alone is TLS/reverse proxy, not sufficient DDoS
  control.
- Keep engine, rollup-admin, metrics, Docker, and SSH management interfaces
  private.
- Use Safe-controlled ownership and independent hardware-backed/hot keys; do
  not reuse the testnet controller key.
- Publish WNS only after audit, normalization policy, resolver standard,
  reserved-name policy, and a tested upgrade/governance process.
