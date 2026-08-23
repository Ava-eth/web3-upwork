# Workchain Testnet Faucet

`WorkchainFaucet` distributes native WORK, not an ERC-20 token.

- Network: Workchain Testnet (`1114`), RPC `https://rpc.workchain.website`.
- Contract: `0x31f0098b91C0BcE03c2E34F85470192982118807`.
- Deployment transaction: `0xe9419bb2169c9be39968c8d0caa9f8fc30aa683839ce828808d0af25490ef501`.
- Initial reserve: `10,000 WORK` (`100,000` claims).
- ABI: `WorkchainFaucet.artifact.json` (`abi` field).

- Default drip: `0.1 WORK`.
- Default cooldown: `24 hours` per recipient address.
- Owner controls: pause/unpause, drip amount, cooldown, ownership transfer, and recovery of unused balance.
- Funding: send native WORK directly to the deployed faucet address.
- `claim()` lets a funded wallet claim directly. `claimTo(recipient)` lets a relayer pay gas and deliver WORK to a new, zero-balance wallet.

The on-chain cooldown is address-based only. A public website should add a CAPTCHA, IP/device rate limits, and abuse monitoring; an on-chain faucet cannot prevent users from creating multiple wallets.

For a first-time wallet with no WORK, the website must call a protected server-side relayer which submits `claimTo(recipient)` and pays the transaction gas. Do not expose the admin key in a browser application. Keep the relayer behind CAPTCHA, request limits, and an allow/deny list.
