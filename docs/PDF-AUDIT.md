# WorkChain spec-vs-app audit

Source: `We_build_now.pdf` (v0.1 draft). Every item below is a mismatch between the
document and the current code, or a specified mechanic that is not implemented yet.
Ordered by severity.

## A. Contradicts the spec — should be fixed

| # | Spec | App today | Where |
|---|---|---|---|
| A1 | §7.2 bond is **client-set**, bounded $0.01–$5.00 USD-equivalent via oracle, **non-refundable always**, split 50% burn / 50% stakers | Flat 5 WORK, halved for stakers, `refundable: true` at the 2,000 tier, waived entirely for Pro/3,000 | `src/lib/apply-fees.ts`, `src/routes/jobs.$jobId.tsx` |
| A2 | §7.8 the 2,000 tier is **WORK Refund** — bond applies in full, only the staker's share of the *burned* half is credited back | Modeled as a 50% discount + refund | `src/lib/apply-fees.ts` |
| A3 | §2.2 gas is native metering, targeted at a stable USD cost per action | Hard-coded 0.25 WORK app-level surcharge | `src/lib/apply-fees.ts` |
| A4 | §3 settlement chains are Ethereum, Base, **BNB Chain, Avalanche, Solana** | Ethereum, Base, Polygon, Arbitrum, Optimism | `src/lib/settlement.ts` |
| A5 | §7.3 planning price $0.002 | `WORK_PRICE_USD = 0.1` in swap quoting (50× off; `chain-parameters.ts` has the right value) | `src/lib/settlement.ts` |
| A6 | §1.1 "Not a custodial platform" | `custodial_wallets` in-app wallet holds user settlement assets | `src/lib/wallet.server.ts`, `/dashboard/wallet` |
| A7 | §6.7 reputation is a bounded **0–1000** score with fixed component caps (Job Success 400, Review 150, Repeat Client 150, Verification 100, Stake 100, Age 100, uncapped appeal/spam/abuse deductions) and volume ConfidenceFactor | Custom 0–100 score with different buckets, no confidence factor, no repeat-client or age component, premium bonus (not in spec) | `src/lib/reputation.ts` |
| A8 | §5.3 appeals decided by a **staked, randomized reviewer pool** with quorum + AI-generated recommendation | Single admin adjudicates | `src/lib/appeals.server.ts`, `/dashboard/appeals` |
| A9 | §4.2 a job cannot open for applications until **funded** — "hard contract requirement, not UI convention" | Jobs are listable and applicable while `created` | `src/lib/marketplace.ts`, `src/lib/escrow.ts` |
| A10 | §4.5 cancellation **requires a reason**; cancelling after a freelancer is selected opens an appeal, never an auto-refund | `cancelled` is a plain terminal state, no reason, no appeal branch | `src/lib/escrow.ts` |

## B. Specified but missing

- §4.4 **response-window timeout** on submitted work (3–7d milestone, 14d full) with configurable auto-release / auto-appeal. Nothing enforces it — a silent client stalls forever.
- §4.2 `Rejected` and `Timed Out` states are absent from the escrow enum.
- §7.9 **free-mode job posting fee** (flat WORK per listing) — not charged.
- §3.3 **settlement fee**: 0% native, one disclosed % on external chains, with reputation-tier discounts. No fee model exists.
- §4.3 Step 2 client approval must carry a **1–5 star rating** (Review Weight depends on it). Reviews exist but are decoupled from the approval attestation.
- §6.6 **wallet recovery / healing** — compromise freeze, KYC re-verification path, guardians, 3–7 day time-lock, contested migrations routed to the reviewer pool. Entirely absent; identity is effectively wallet-as-identity, the model the doc explicitly rejects.
- §6.2 **KYC attestation model** (third-party provider signature, revocability, non-transferability). App has a `verified` flag only.
- §5.2 evidence admissibility rule: only on-platform communication counts — not stated in the appeal UI.
- §8.1 AML/sanctions screening, velocity limits for unverified accounts, collusion detection.
- §9.2 **direct engagement / bring-your-own-talent** hire path (skips bidding, no bond).
- §4.7 hourly mode cycle (period attestation, rolling funding, auto-release, hours-only dispute). Jobs can be `contract_type: hourly` but there is no billing cycle behind it.
- §12 governance (staked WORK voting, delegation).

## C. Scope drift to watch

- ChainHub is spec'd as **native-only** onboarding quests feeding the reputation score (§9.3). The app lets organisations publish arbitrary campaigns — the Galxe-style open marketplace the doc explicitly puts out of scope. Quest completion also does not feed badge tiers.
- §8.3 invariant to assert in code: **a client account must never receive freelancer bonds.**
- Marketing language: the treasury sale (§7.5) must not be presented as an AMM or "decentralized liquidity" until the §7.6 DEX migration.

## D. Suggested order of work

1. A1–A3 + B free-mode fee — one pass over the fee/bond layer (`apply-fees.ts`, post-job, job detail).
2. A9 + A10 + B timeouts/rejected state — escrow state machine completeness.
3. A7 — port the §6.7 formula verbatim, 0–1000.
4. A4/A5 — settlement chain list and planning price.
5. A8/B recovery + KYC attestation — largest, protocol-level; needs its own plan.
