# WORK CHAIN - Platform Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        WORK CHAIN PLATFORM                       │
│            Professional Hiring Infrastructure for Web3           │
└─────────────────────────────────────────────────────────────────┘

┌───────────────────┐     ┌───────────────────┐     ┌──────────────────┐
│   FREELANCERS/    │     │   COMPANIES/      │     │   PLATFORM       │
│   CONTRIBUTORS    │────▶│   DAOS/           │────▶│   ADMINS         │
│                   │     │   PROTOCOLS       │     │                  │
└───────────────────┘     └───────────────────┘     └──────────────────┘
        │                          │                          │
        │                          │                          │
        ▼                          ▼                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    WALLET CONNECTION LAYER                       │
│  MetaMask • Coinbase • Trust • Rainbow • WalletConnect • More    │
│               (wagmi v2 + RainbowKit v2)                        │
└─────────────────────────────────────────────────────────────────┘
        │                          │                          │
        ▼                          ▼                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                           │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐   │
│  │  Job Listings  │  │   Proposals    │  │  Milestones    │   │
│  │  & Search      │  │   & Bids       │  │  & Escrow      │   │
│  └────────────────┘  └────────────────┘  └────────────────┘   │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐   │
│  │  Profiles &    │  │  Organizations │  │  Reviews &     │   │
│  │  Reputation    │  │  & Verification│  │  Ratings       │   │
│  └────────────────┘  └────────────────┘  └────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DATA LAYER (Supabase)                      │
│  PostgreSQL Database with Real-time Subscriptions                │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BLOCKCHAIN LAYER (Future)                     │
│  • Escrow Smart Contracts (USDC, DAI, ETH)                      │
│  • Reputation NFTs/Tokens (Non-transferable)                    │
│  • On-chain Dispute Resolution                                   │
│  • Multi-chain Support (Mainnet, Polygon, Arbitrum, etc.)       │
└─────────────────────────────────────────────────────────────────┘
```

## Job Types & Use Cases

```
┌─────────────────────────────────────────────────────────────────┐
│                          JOB TYPES                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  FREELANCE              │  Full-time              │  Part-time  │
│  ├─ Smart contracts     │  ├─ Core team           │  ├─ Advisors│
│  ├─ Audits              │  ├─ Eng managers        │  └─ Coaches │
│  ├─ Design              │  └─ Product leads       │             │
│  └─ Content             │                         │             │
│                                                                  │
│  DAO CONTRIBUTOR        │  Grants                 │  Bounties   │
│  ├─ Governance          │  ├─ Research            │  ├─ Bugs    │
│  ├─ Operations          │  ├─ Public goods        │  ├─ Features│
│  └─ Treasury            │  └─ Tooling             │  └─ Docs    │
│                                                                  │
│  CAMPAIGNS              │  Ambassador             │  Hackathons │
│  ├─ KOL campaigns       │  ├─ Regional leads      │  ├─ Prizes  │
│  ├─ TaskOn/Galxe        │  ├─ Community reps      │  └─ Tracks  │
│  └─ Quest systems       │  └─ University programs │             │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Data Model

```
┌─────────────────────────────────────────────────────────────────┐
│                       PROFILES (Users)                           │
├──────────────────────────────────────────────────────────────────┤
│ • Wallet address (primary key)                                   │
│ • Display name, bio, avatar                                      │
│ • Skills & role (freelancer/client/both)                        │
│ • Social links (GitHub, Twitter, ENS, Discord)                  │
│ • Verification badges (developer, identity, KYC)                │
│ • Reputation (score, jobs completed, earnings, success rate)    │
│ • Portfolio links (GitHub, Gitcoin, Galxe, TaskOn, websites)   │
└──────────────────────────────────────────────────────────────────┘
                               │
                               │ creates
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                     ORGANIZATIONS (Companies)                    │
├──────────────────────────────────────────────────────────────────┤
│ • Wallet address, name, description                              │
│ • Website, logo, industry, company size                         │
│ • Verification (verified, KYC completed, verification date)     │
│ • Trust metrics (score, jobs posted, avg payment time, rate)    │
│ • Social links (Twitter, Discord, GitHub org)                   │
└──────────────────────────────────────────────────────────────────┘
                               │
                               │ posts
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                        JOBS (Listings)                           │
├──────────────────────────────────────────────────────────────────┤
│ • Title, description, budget, tags, status                       │
│ • Job type (freelance, full-time, DAO, bounty, grant, etc.)    │
│ • Compensation (USDC, ETH, tokens, equity, fiat, mixed)         │
│ • Salary range (min, max, public visibility)                    │
│ • Location (remote, hybrid, onsite, anywhere)                   │
│ • Experience level (entry, mid, senior, lead, principal)        │
│ • Duration (weeks for contracts)                                 │
│ • Flags (company verified, escrow enabled)                      │
└──────────────────────────────────────────────────────────────────┘
                               │
                               │ receives
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      PROPOSALS (Applications)                    │
├──────────────────────────────────────────────────────────────────┤
│ • Freelancer address, message, bid amount                        │
│ • Status (pending, accepted, rejected, withdrawn)               │
│ • Linked to job                                                  │
└──────────────────────────────────────────────────────────────────┘
                               │
                               │ breaks into
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MILESTONES (Escrow Payments)                  │
├──────────────────────────────────────────────────────────────────┤
│ • Title, description, amount                                     │
│ • Status (pending, in_progress, submitted, approved, paid)      │
│ • Dates (due, completed, approved, paid)                        │
│ • Linked to job and proposal                                     │
└──────────────────────────────────────────────────────────────────┘
                               │
                               │ results in
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      REVIEWS (Two-way Ratings)                   │
├──────────────────────────────────────────────────────────────────┤
│ • Reviewer & reviewee addresses                                  │
│ • Overall rating (1-5 stars)                                     │
│ • Dimension ratings (communication, quality, timeliness)        │
│ • Review text                                                    │
│ • Type (client-to-freelancer or freelancer-to-client)          │
└──────────────────────────────────────────────────────────────────┘
```

## User Flows

### Freelancer Journey

```
1. Connect Wallet
   └─▶ Create Profile
       └─▶ Add Skills & Portfolio
           └─▶ Browse Jobs (filter by type, compensation, etc.)
               └─▶ Submit Proposal
                   └─▶ Get Accepted
                       └─▶ Complete Milestones
                           └─▶ Get Paid & Reviewed
                               └─▶ Build Reputation
```

### Company Journey

```
1. Connect Wallet
   └─▶ Create Organization Profile
       └─▶ Get Verified (optional)
           └─▶ Post Job (any type)
               └─▶ Set Milestones (optional)
                   └─▶ Review Proposals
                       └─▶ Accept Candidate
                           └─▶ Approve Milestones
                               └─▶ Release Payment
                                   └─▶ Leave Review
```

## Tech Stack

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
├──────────────────────────────────────────────────────────────────┤
│ • React 19                                                       │
│ • TypeScript                                                     │
│ • TanStack Router + TanStack Start (SSR)                        │
│ • Tailwind CSS v4                                               │
│ • Radix UI Components                                            │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        WEB3 LAYER                                │
├──────────────────────────────────────────────────────────────────┤
│ • wagmi v2 (React hooks for Ethereum)                           │
│ • viem v2 (TypeScript Ethereum library)                         │
│ • RainbowKit v2 (wallet connection UI)                          │
│ • Supports 18+ wallets                                           │
│ • Multi-chain (Mainnet, Polygon, Arbitrum, Optimism, Base)     │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        BACKEND                                   │
├──────────────────────────────────────────────────────────────────┤
│ • Supabase (PostgreSQL)                                          │
│ • Real-time subscriptions                                        │
│ • Row Level Security (RLS)                                       │
│ • Serverless functions (planned)                                 │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    FUTURE: BLOCKCHAIN                            │
├──────────────────────────────────────────────────────────────────┤
│ • Solidity smart contracts (escrow, reputation)                 │
│ • USDC/DAI/USDT support                                         │
│ • Milestone-based releases                                       │
│ • Dispute resolution                                             │
│ • Non-transferable reputation tokens                            │
└──────────────────────────────────────────────────────────────────┘
```

## Security Model

```
┌─────────────────────────────────────────────────────────────────┐
│                      AUTHENTICATION                              │
├──────────────────────────────────────────────────────────────────┤
│ • Wallet signature-based auth (no passwords)                     │
│ • Address normalization (lowercase)                              │
│ • Admin wallet allowlist (from database)                        │
│ • Session management via wagmi                                   │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      AUTHORIZATION                               │
├──────────────────────────────────────────────────────────────────┤
│ • Supabase Row Level Security (RLS)                             │
│ • Server-side admin checks                                       │
│ • Client wallet must match profile address for updates          │
│ • Organization ownership validation                              │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                       TRUST SYSTEMS                              │
├──────────────────────────────────────────────────────────────────┤
│ • Company verification badges                                    │
│ • Freelancer identity verification (KYC optional)               │
│ • Two-way review system                                          │
│ • Trust scores for organizations                                 │
│ • Reputation scores for freelancers                             │
│ • Payment history tracking                                       │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   PAYMENT SECURITY (Future)                      │
├──────────────────────────────────────────────────────────────────┤
│ • Smart contract escrow (audited)                                │
│ • Milestone-based releases                                       │
│ • Multi-sig for large amounts (optional)                        │
│ • Dispute resolution mechanism                                   │
│ • Time-locked payments                                           │
└──────────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                        PRODUCTION                               │
└────────────────────────────────────────────────────────────────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │   Frontend   │  │   Supabase   │  │   Smart      │
    │   (Vercel/   │  │   (Hosted)   │  │   Contracts  │
    │   Cloudflare)│  │              │  │   (Mainnet)  │
    └──────────────┘  └──────────────┘  └──────────────┘
           │                  │                  │
           │                  │                  │
           └──────────────────┴──────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │   CDN (Static    │
                    │   Assets)        │
                    └──────────────────┘
```

## Scalability Considerations

### Phase 1: MVP (Current)
- Supabase free tier: 500MB database, 2GB bandwidth
- Supports ~10k users
- No smart contracts yet

### Phase 2: Growth (6-12 months)
- Upgrade Supabase to Pro: 8GB database, 250GB bandwidth
- Deploy smart contracts on mainnet
- Supports ~100k users

### Phase 3: Scale (1-2 years)
- Supabase Team tier or custom PostgreSQL
- Multi-region deployment
- L2 scaling solutions (Polygon, Arbitrum)
- Indexer services (The Graph)
- Supports 1M+ users

## Future Enhancements

```
┌─────────────────────────────────────────────────────────────────┐
│                     AI & AUTOMATION                              │
├──────────────────────────────────────────────────────────────────┤
│ • AI-powered candidate matching                                  │
│ • Automated skill verification                                   │
│ • Smart job recommendations                                      │
│ • Natural language search                                        │
│ • Resume parsing                                                 │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    SOCIAL FEATURES                               │
├──────────────────────────────────────────────────────────────────┤
│ • Direct messaging                                               │
│ • Video interviews                                               │
│ • Team collaboration spaces                                      │
│ • Professional networking                                        │
│ • Referral system                                                │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      GOVERNANCE                                  │
├──────────────────────────────────────────────────────────────────┤
│ • Platform governance token                                      │
│ • DAO for platform decisions                                     │
│ • Community-driven features                                      │
│ • Fee adjustments via voting                                     │
└──────────────────────────────────────────────────────────────────┘
```

---

**Last Updated**: January 2026
