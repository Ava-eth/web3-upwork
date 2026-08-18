# WorkChain spec-vs-app audit

Source: `We_build_now.pdf` (v0.1 draft). Status is tracked against the current code.

## A. Fixed

| # | Spec | Implementation |
|---|---|---|
| A1 | §7.2 client-set bond, $0.01–$5.00, non-refundable always, 50% burn / 50% stakers | `bond_usd` on `jobs` (validated 0.01–5.00 by trigger), set in the post-job form; `computeApplyCost` converts at the planning price, splits burn/staker and never marks the bond refundable |
| A2 | §7.8 the 2,000 tier is **WORK Refund**, not a discount | Bond charged in full at every tier; 2,000+ stakers get the burned-half share credited back as a `refund` transaction |
| A3 | §2.2 gas is native metering at a stable USD cost | `ESTIMATED_GAS_WORK = TARGET_ACTION_GAS_USD / PLANNING_PRICE`, presented as a metered estimate |
| A4 | §3 settlement chains | Ethereum, Base, BNB Chain, Avalanche (EVM) + Solana declared as non-EVM settlement |
| A5 | §7.3 planning price $0.002 | `WORK_PRICE_USD = PLANNING_PRICE` |
| A7 | §6.7 bounded 0–1000 score | `computeReputationBreakdown` with Job Success 400 / Review 150 / Repeat Client 150 / Verification 100 / Stake 100 / Age 100, uncapped deductions and a volume ConfidenceFactor; tiers at 400 / 650 / 850 |
| A9 | §4.2 no applications before funding | Applications are rejected server-side unless `escrow_state = 'funded'`, and the bid form is replaced by an explanation on unfunded jobs |
| A10 | §4.5 cancellation requires a reason; after selection it opens an appeal | `cancelEscrow` requires a reason and routes to `disputed` when a freelancer is assigned |
| B | §4.4 response window | `response_window_days`, `response_deadline_at`, `timeout_action` on `jobs`; deadline set on submission, overdue banner and auto-release / auto-appeal resolution in the escrow panel |
| B | §4.2 `Rejected` / `Timed Out` states | Added to the escrow enum, the label/colour maps and the panel actions |
| B | §7.9 free-mode posting fee | Flat WORK listing fee charged on publish, waived for premium; refunded if the insert fails |

## B. Still missing

- §3.3 settlement fee: 0% native, one disclosed % on external chains, with reputation-tier discounts.
- §4.3 client approval must carry a 1–5 star rating bound to the attestation.
- §6.6 wallet recovery / healing — compromise freeze, KYC re-verification, guardians, 3–7 day time-lock, contested migrations to the reviewer pool.
- §6.2 KYC attestation model (provider signature, revocability, non-transferability).
- §5.2 evidence admissibility rule not stated in the appeal UI.
- §8.1 AML/sanctions screening, velocity limits, collusion detection.
- §9.2 direct engagement / bring-your-own-talent hire path.
- §4.7 hourly billing cycle (period attestation, rolling funding, hours-only dispute).
- §12 governance (staked WORK voting, delegation).

## C. Open protocol-level decisions

- A6 §1.1 "not a custodial platform" vs. the in-app `custodial_wallets` balance. The wallet is currently how bonds, gas and listing fees are paid; removing it requires the WORK precompile flow to exist first.
- A8 §5.3 appeals are decided by a single admin today; the staked randomized reviewer pool with quorum and AI recommendation is unbuilt.
- §9.3 ChainHub is spec'd as native-only onboarding quests feeding reputation; the app allows arbitrary org campaigns and quest completion does not feed badge tiers.
- §8.3 invariant to assert in code: a client account must never receive freelancer bonds.
