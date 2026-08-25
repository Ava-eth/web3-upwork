# WORK CHAIN — Native Token & Gas Asset Architecture

> [!IMPORTANT]
> **CRITICAL RULE FOR ALL AI ASSISTANTS & SESSIONS:**
> **WE DO NOT USE ANY SECONDARY, ERC-20, OR ALTERNATIVE TOKEN.**
> **THE ONLY TOKEN ASSET ACROSS THE ENTIRE WORK CHAIN PLATFORM (FAUCET, ESCROWS, REWARDS, DISTRIBUTION CONTRACT, BRIDGE, AND GAS) IS THE NATIVE `WORK` GAS TOKEN.**

---

## Token Specifications & Balances

1. **Native Token Name**: `WORK` (also referred to as `CGT` / Work Chain Gas Token)
2. **Chain ID**: `1114` (WorkChain L2 Testnet)
3. **Primary Initial Treasury / Deployer Account**:
   - Address: `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`
   - Balance: **~98.99 Billion native WORK tokens** (`98,999,998,999.99+ WORK`)
4. **Usage Rules**:
   - All contract funding (Distribution Contract, Escrows, Staking, Faucet) MUST be performed using native `WORK` gas tokens sent from or minted by the genesis deployer account (`0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`).
   - Do NOT deploy, mint, or fund using external ERC-20 tokens or auxiliary test tokens.
