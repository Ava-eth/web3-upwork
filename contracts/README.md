# Smart Contracts - Three-Layer System

## Overview

WORK CHAIN uses a revolutionary three-layer contract system that goes beyond simple escrow to create a complete, fair, and transparent work agreement infrastructure.

## The Three Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                    1. EMPLOYMENT CONTRACT                        │
│  The Agreement - Defines scope, milestones, terms               │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    2. ESCROW CONTRACT                            │
│  The Protection - Holds funds, releases payments                │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    3. APPEAL CONTRACT                            │
│  The Justice - Resolves disputes fairly and transparently       │
└─────────────────────────────────────────────────────────────────┘
```

## Why This Matters

**Traditional platforms:**
- Client deposits money
- Freelancer delivers (maybe)
- Client releases payment (maybe)
- Dispute? Hope the platform moderator is fair

**WORK CHAIN:**
- Smart contract enforces terms
- Escrow is immutable and transparent
- Appeals are decentralized and evidence-based
- Nobody (not even us) can steal or manipulate funds
- Reputation follows you on-chain

## Contract Architecture

### 1. Employment Contract

**Purpose:** The source of truth for the work agreement

**Contains:**
```solidity
struct EmploymentContract {
    address client;
    address freelancer;
    string scope;                    // IPFS hash of detailed scope
    Milestone[] milestones;
    uint256 totalBudget;
    address paymentToken;            // USDC, DAI, ETH, etc.
    uint256 deadline;
    uint256 platformFeePercent;      // e.g., 250 = 2.5%
    ContractStatus status;
    uint256 createdAt;
    bytes32 ipfsHash;                // Full contract details on IPFS
}

struct Milestone {
    string description;
    uint256 amount;
    uint256 deadline;
    MilestoneStatus status;
    bytes32 deliverablesHash;        // IPFS hash of what should be delivered
    uint256 completedAt;
}

enum ContractStatus {
    Pending,        // Created, awaiting client deposit
    Active,         // Funds deposited, work in progress
    Completed,      // All milestones done
    Cancelled,      // Cancelled before start
    InAppeal        // Dispute opened
}

enum MilestoneStatus {
    Pending,
    InProgress,
    Submitted,
    Approved,
    Rejected,
    InDispute
}
```

**Key Functions:**
- `createContract()` - Client creates employment contract
- `acceptContract()` - Freelancer accepts terms
- `submitMilestone()` - Freelancer submits work
- `approveMilestone()` - Client approves work
- `openAppeal()` - Either party opens dispute

**Security:**
- Only client can approve milestones
- Only freelancer can submit work
- Neither can modify scope after acceptance
- All changes are logged on-chain

### 2. Escrow Contract

**Purpose:** Hold and release funds according to employment contract

**Contains:**
```solidity
struct Escrow {
    uint256 contractId;
    address paymentToken;
    uint256 totalAmount;
    uint256 releasedAmount;
    uint256 frozenAmount;            // Frozen during appeal
    bool appealActive;
    address escrowAddress;
    mapping(uint256 => bool) milestoneReleased;
}
```

**Key Functions:**
- `depositFunds()` - Client deposits payment tokens
- `releaseMilestone()` - Release payment for approved milestone
- `freezeEscrow()` - Freeze funds when appeal opens
- `unfreezeEscrow()` - Unfreeze after appeal resolves
- `refundClient()` - Return funds (only via appeal resolution)
- `emergencyWithdraw()` - Time-locked safety mechanism

**Security Features:**
- Funds locked until milestone approval
- Automatic release on approval (client can't withhold)
- Frozen during appeals (nobody can withdraw)
- Multi-sig support for large amounts
- Emergency time-lock (if client disappears after work is done)

**Supported Tokens:**
- USDC (primary)
- USDT
- DAI
- WETH
- Platform governance token (future)

### 3. Appeal Contract ⭐

**Purpose:** Decentralized dispute resolution system

**Contains:**
```solidity
struct Appeal {
    uint256 contractId;
    address appellant;               // Who opened appeal
    AppealType appealType;
    string reason;
    bytes32 evidenceHash;            // IPFS hash of evidence
    uint256 openedAt;
    uint256 evidencePeriodEnd;       // When evidence collection closes
    AppealStatus status;
    JuryVote[] votes;
    AppealResolution resolution;
}

enum AppealType {
    NonPayment,                      // Client won't pay
    NonDelivery,                     // Freelancer didn't deliver
    ScopeChange,                     // Requirements changed midway
    QualityDispute,                  // Deliverable quality issues
    Plagiarism,                      // Work stolen/copied
    Abandonment,                     // Party disappeared
    EndlessRevisions,                // Client keeps requesting changes
    Other
}

enum AppealStatus {
    Open,                            // Appeal opened
    EvidenceCollection,              // Parties submitting evidence
    AIReview,                        // AI analyzing case
    AIProposal,                      // AI suggested resolution
    JurySelection,                   // Selecting jury members
    JuryReview,                      // Jury analyzing evidence
    Voting,                          // Jury voting
    Resolved,                        // Decision made
    Executed                         // Resolution executed on escrow
}

struct JuryVote {
    address juror;
    VoteDecision decision;
    string reasoning;
    uint256 votedAt;
    uint256 confidence;              // 1-100 how confident
}

enum VoteDecision {
    FavorFreelancer,                 // Freelancer wins
    FavorClient,                     // Client wins
    Split,                           // Partial refund/payment
    Abstain                          // Not enough info
}

struct AppealResolution {
    uint256 clientRefundPercent;     // e.g., 5000 = 50%
    uint256 freelancerPaymentPercent;
    uint256 platformRetainPercent;   // For egregious violations
    string rationale;
    bool executed;
}
```

**The Appeal Process:**

```
1. APPEAL OPENED
   ├─ Appellant deposits appeal fee (anti-spam)
   ├─ Escrow funds frozen immediately
   ├─ Evidence collection period starts (48-72 hours)
   └─ Case record created on-chain

2. EVIDENCE COLLECTION
   ├─ Both parties submit evidence
   │  ├─ Chat logs (IPFS)
   │  ├─ Files/deliverables (IPFS)
   │  ├─ GitHub commits
   │  ├─ Milestone history
   │  └─ Wallet transactions
   └─ All timestamped and immutable

3. AI REVIEW (Optional but recommended)
   ├─ AI analyzes contract terms
   ├─ Reviews all evidence
   ├─ Checks historical behavior
   ├─ Proposes fair resolution
   └─ If both parties accept → DONE
       If either rejects → Proceed to jury

4. JURY SELECTION
   ├─ Pool of qualified jurors
   │  ├─ High reputation score
   │  ├─ Verified identity
   │  ├─ 10+ completed contracts
   │  ├─ Staked tokens (optional)
   │  └─ No conflict of interest
   ├─ Random selection (3-5 jurors)
   └─ Jurors have 48 hours to review

5. JURY VOTING
   ├─ Each juror reviews evidence independently
   ├─ Submits vote and reasoning
   ├─ Votes are hidden until all submitted
   ├─ Majority decision wins
   └─ Jurors earn rewards for participating

6. RESOLUTION EXECUTION
   ├─ Smart contract executes decision
   ├─ Escrow released according to vote
   ├─ Reputation scores updated
   ├─ Appeal fee returned to winner
   └─ Case closed permanently
```

**Key Functions:**
- `openAppeal()` - Open dispute (pays fee)
- `submitEvidence()` - Add evidence to case
- `proposeAIResolution()` - AI suggests solution
- `acceptAIResolution()` - Accept AI proposal
- `selectJury()` - Randomly select jurors
- `submitJuryVote()` - Juror casts vote
- `executeResolution()` - Apply jury decision
- `challengeVote()` - Request new jury (costs more)

**Security:**
- Evidence is immutable once submitted
- Jury selection is cryptographically random
- Votes are hidden until reveal period
- Appeals can't be cancelled once opened
- Platform can't override jury decisions
- All actions logged on-chain

## Complete Flow Example

### Successful Job Flow:
```
1. Client creates Employment Contract
   └─ Defines: 3 milestones, $10,000 USDC, 60 days

2. Freelancer reviews and accepts
   └─ Contract status: Pending → Active

3. Client deposits funds to Escrow
   └─ $10,000 USDC locked in contract

4. Freelancer completes Milestone 1
   ├─ Submits work (IPFS hash)
   └─ Client approves
       └─ Escrow releases $3,000 USDC

5. Freelancer completes Milestone 2
   ├─ Submits work
   └─ Client approves
       └─ Escrow releases $3,000 USDC

6. Freelancer completes Milestone 3
   ├─ Submits work
   └─ Client approves
       └─ Escrow releases $4,000 USDC

7. Contract marked Complete
   ├─ Both parties review each other
   └─ Reputation scores updated
```

### Dispute Flow:
```
1. Freelancer completes work
2. Client refuses to approve (unjustly)

3. Freelancer opens Appeal
   ├─ Pays 0.5% appeal fee (~$50)
   ├─ Reason: "Client non-payment despite completion"
   └─ Escrow frozen immediately

4. Evidence Collection (48 hours)
   Client submits:
   ├─ "Work doesn't match requirements"
   └─ Screenshots of issues
   
   Freelancer submits:
   ├─ Original scope document
   ├─ Delivered files matching scope
   ├─ Chat logs showing client approval
   └─ GitHub commits proving work done

5. AI Review
   ├─ Analyzes: Scope matches deliverables
   ├─ Checks: Chat logs confirm client satisfaction
   ├─ Proposes: 100% payment to freelancer
   └─ Client rejects → Proceed to jury

6. Jury Selection
   ├─ 5 qualified jurors selected randomly
   ├─ Each reviews case independently
   └─ 48 hours to submit vote

7. Jury Votes
   ├─ Juror 1: Favor Freelancer (90% confidence)
   ├─ Juror 2: Favor Freelancer (85% confidence)
   ├─ Juror 3: Favor Freelancer (95% confidence)
   ├─ Juror 4: Split 80/20 (client gets 20% refund)
   └─ Juror 5: Favor Freelancer (88% confidence)

8. Result: 4/5 Favor Freelancer
   ├─ Resolution: 100% payment to freelancer
   ├─ Appeal fee returned to freelancer
   └─ Client reputation score decreased

9. Execution
   ├─ Escrow releases $4,000 to freelancer
   ├─ Freelancer leaves review
   ├─ Client reputation marked: "Lost appeal"
   └─ Case closed on-chain
```

## Reputation System Integration

Every contract interaction affects on-chain reputation:

### Positive Actions:
- Complete contract on time: +100 points
- Receive 5-star review: +50 points
- Win justified appeal: +150 points
- No appeals after 10 contracts: +200 points
- Client pays early: +25 points

### Negative Actions:
- Lose appeal: -200 points
- Late delivery: -50 points
- Abandon project: -500 points
- Fraud/plagiarism: -1000 points + platform ban
- Excessive appeals: -100 points each

### Company Reputation Displayed:
```
Polygon Labs
★★★★★ 4.9 (127 reviews)

┌──────────────────────────────────────┐
│ TRUST METRICS                        │
├──────────────────────────────────────┤
│ Pays on time        97%              │
│ Response time       3.2 hours        │
│ Appeals             2 won, 14 lost   │
│ Avg contract        $8,500 USDC      │
│ Repeat hire rate    91%              │
│ Total paid out      $1.2M            │
│ Active contracts    8                │
└──────────────────────────────────────┘

⚠️ Lost Appeal History:
- Dec 2025: Scope creep dispute
- Nov 2025: Payment delay (resolved)
```

### Freelancer Reputation Displayed:
```
vitalik.eth
★★★★★ 4.95 (89 reviews)

┌──────────────────────────────────────┐
│ VERIFIED CREDENTIALS                 │
├──────────────────────────────────────┤
│ ✅ Identity Verified (Civic)         │
│ ✅ GitHub: 2,000+ contributions      │
│ ✅ ENS Name Owner                    │
│ ✅ Gitcoin Passport Score: 28/30     │
│ ✅ Galxe: 50+ Web3 credentials       │
│ ✅ TaskOn: 200+ quests completed     │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ PERFORMANCE METRICS                  │
├──────────────────────────────────────┤
│ Completion rate      98%             │
│ On-time delivery     95%             │
│ Appeals              0 lost, 3 won   │
│ Avg delivery speed   2 days early    │
│ Total earned         $250K USDC      │
│ Repeat clients       78%             │
└──────────────────────────────────────┘

🏆 Top Skills:
Solidity (45 contracts) • DeFi (32) • Audits (18)
```

## Contract Deployment

### Mainnet (Production):
- Ethereum Mainnet (high-value contracts)
- Polygon (medium-value contracts)
- Arbitrum (low gas fees)
- Optimism (fast finality)

### Testnet (Development):
- Sepolia
- Mumbai
- Arbitrum Goerli

## Gas Optimization

- Use of EIP-2535 (Diamond Standard) for upgradeability
- Efficient storage packing
- Batch operations where possible
- Layer 2 for smaller contracts
- IPFS for large data (scope, evidence, files)

## Security Audits Required

Before mainnet deployment:
- [ ] OpenZeppelin audit
- [ ] Trail of Bits audit
- [ ] Certik audit
- [ ] Bug bounty program ($100k+)
- [ ] Formal verification of critical functions

## Future Enhancements

1. **Cross-chain appeals** - Dispute on one chain, execute on another
2. **Governance override** - DAO can override in extreme cases
3. **Insurance pool** - Cover losses from bugs or hacks
4. **Reputation NFTs** - Non-transferable proof of work
5. **Automated arbitration** - AI handles 80% of simple cases

---

**Next Steps:**
1. Review Solidity implementation in `/contracts/solidity/`
2. See test cases in `/contracts/tests/`
3. Deploy to testnet following `/contracts/DEPLOYMENT.md`

**Status:** 🚧 Design Complete, Implementation Pending
