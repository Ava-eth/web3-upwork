# Smart Contracts — WORK CHAIN L2

> [!IMPORTANT]
> **CRITICAL TOKEN DIRECTIVE:**
> All smart contracts (`DistributionContract`, `WorkEscrowFactory`, `WNS`, `Faucet`) use exclusively the **native WORK gas token** on WorkChain L2 (`Chain ID 1114`).
> The genesis deployer account `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432` holds **~98 Billion native WORK tokens**.
> All pool allocations and escrow fundings MUST draw from this native WORK token supply.

---

## Contracts Overview

1. `DistributionContract.sol`: Handles native WORK token campaign reward claims and pool funding.
2. `WorkEscrowFactory.sol`: Deploys per-milestone escrows locked with native WORK gas tokens.
3. `WorkEscrow.sol`: Immutable escrow enforcing 2-step approvals (`approveByClient` -> `confirmByFreelancer`), countdown auto-appeals, anti-mid-progress refund protection, and 3-day arbiter dispute resolutions.
