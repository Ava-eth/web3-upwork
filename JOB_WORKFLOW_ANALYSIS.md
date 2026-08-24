# WorkChain Job Workflow Analysis

## Complete Job Lifecycle Documentation

### 1. JOB POSTING (Client Side)
**File:** `src/routes/post-job.tsx`

**Flow:**
1. **Access Control:**
   - Only "client" and "anonymous" account types can post jobs
   - Freelancer accounts are blocked with a notice to add client account type

2. **Job Creation Form:**
   - **Basic Info:** Title (140 chars), Description (5000 chars)
   - **Job Details:**
     - Contract Type: Fixed Price or Hourly Rate
     - Job Type: Freelance, Full-time, Part-time, DAO Contributor, Grants, Bounty, Campaign, Ambassador, Hackathon, Advisory, Internship
     - Experience Level: Entry, Mid, Senior, Expert
     - Location: Remote, Hybrid, On-site
     - Duration: Weeks (optional)
   - **Compensation:**
     - Currency: USDC, USDT, ETH, DAI
     - Budget (fixed) or Min/Max Hourly Rate
   - **Protocol Settings:**
     - Application Bond: $2-$100 USD (charged in WORK at oracle rate)
     - Response Window: 3-30 days
     - Timeout Action: Auto-release or Auto-appeal
   - **Skills:** Up to 8 tags

3. **Listing Cost:**
   - Non-premium: Listing fee + gas (paid in WORK from in-app wallet)
   - Premium: Only metered gas
   - Charged via `chargeJobPostingFee()` before job creation
   - Refunded if creation fails

4. **Important Note:**
   - Job is created with status "open" but escrow_state "created"
   - **Applications won't open until escrow is funded** (contract requirement)

---

### 2. ESCROW FUNDING (Client Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **Trigger:** Client clicks "Fund escrow" button on job detail page
2. **Process:**
   - Transfers `budget_usdc` amount of USDC from client wallet to `PREMIUM_TREASURY` on Base network
   - Transaction hash recorded
   - Calls `fundEscrow()` server function
   - Updates `escrow_state` from "created" → "funded"
   - Updates `funded_amount_usdc`

3. **State After Funding:**
   - Job status remains "open"
   - Escrow state: "funded"
   - Applications are now open for freelancers

---

### 3. BIDDING & APPLICATION (Freelancer Side)
**File:** `src/routes/jobs.$jobId.tsx`

**Flow:**
1. **Access Control:**
   - Only "freelancer" account types can apply
   - Client and anonymous accounts blocked

2. **Application Requirements:**
   - Escrow must be "funded" (contract requirement check in UI)
   - Cannot apply if already submitted proposal

3. **Application Form:**
   - Bid amount (USDC)
   - Cover message (up to 2000 chars)

4. **Application Cost Breakdown:**
   - Client-set bond (e.g., $5-$100 in WORK)
   - Metered gas in WORK
   - Split: 50% burned, 50% to stakers
   - Premium users get WORK Refund credit

5. **Process:**
   - Cost charged from in-app WORK wallet via `applyToJob()`
   - **Bond is non-refundable** (protocol rule)
   - Proposal recorded with status "pending"

6. **UI Notice:**
   - Shows application cost breakdown before submission
   - Displays current WORK balance with "Top up" link

---

### 4. HIRING PROCESS (Client Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **Viewing Proposals:**
   - All proposals displayed on job detail page
   - Shows: freelancer address, bid amount, cover message

2. **Hiring Action:**
   - Client clicks "Hire" button next to chosen proposal
   - Calls `hireFreelancer()` with:
     - jobId
     - freelancer address
     - proposalId
   - Updates escrow state: "funded" → "in_progress"
   - Sets `assigned_freelancer` field
   - Proposal status updated to "accepted"
   - Opens private contract room for both parties

3. **Result:**
   - Freelancer gets access to contract room
   - Work phase begins
   - Other proposals remain in "pending" state

---

### 5. CONTRACT ROOM / CHAT
**File:** `src/components/contract-room.tsx`

**Participants:**
- Client
- Assigned Freelancer
- Reviewer (only after appeal is opened)

**Features:**
1. **Messaging:**
   - End-to-end thread between client and freelancer
   - Supports attachments (URLs)
   - System messages for state changes
   - Real-time updates (15s polling)
   - Auto-scroll to latest message

2. **Access Control:**
   - Only visible to client and assigned freelancer
   - Reviewer gains access when appeal opens
   - Other users see "Private contract room" notice

3. **Role Display:**
   - "You: Client" / "You: Freelancer" / "You: Reviewer"
   - Each message shows sender role

4. **Appeal Integration:**
   - "Open Appeal" button visible when no appeal exists
   - Appeal status badge when active
   - Evidence submission within chat

---

### 6. WORK SUBMISSION (Freelancer Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **When:** Escrow state is "in_progress"
2. **Form:**
   - **Notes:** Description of what was delivered (required)
   - **URL:** Link to deliverable (optional)

3. **Process:**
   - Calls `submitWork()` with notes and URL
   - Updates escrow state: "in_progress" → "submitted"
   - Records `submission_notes` and `submission_url`
   - Sets `response_deadline_at` based on client's response window

4. **Response Window:**
   - Countdown starts (e.g., 14 days)
   - Client must approve or reject before deadline
   - If expires: auto-release or auto-appeal based on job settings

---

### 7. REVIEW PROCESS (Client Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **When:** Escrow state is "submitted"
2. **Client Options:**

   **A. APPROVE:**
   - Calls `approveWork()`
   - Updates state: "submitted" → "approved"
   - Ready for payment release

   **B. REQUEST REVISION:**
   - Input: Revision reason (required)
   - Calls `requestRevision()` with reason
   - Updates state: "submitted" → "rejected"
   - Records `rejection_reason`
   - Freelancer sees rejection notice

3. **Response Deadline:**
   - Visual countdown displayed
   - Changes color when overdue (amber warning)
   - If overdue + timeout_action="auto_release":
     - Freelancer can trigger auto-approval
   - If overdue + timeout_action="auto_appeal":
     - Freelancer can trigger auto-appeal

---

### 8. REVISION CYCLE (Freelancer Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **When:** Escrow state is "rejected"
2. **Display:**
   - Rejection reason shown in red alert box
   - "Revision requested" section visible

3. **Action:**
   - Freelancer clicks "Resume work"
   - Calls `resumeAfterRejection()`
   - Updates state: "rejected" → "in_progress"
   - Freelancer can submit again (goes back to step 6)

---

### 9. PAYMENT RELEASE (Client Side)
**File:** `src/components/escrow-panel.tsx`

**Flow:**
1. **When:** Escrow state is "approved"
2. **Process:**
   - Client clicks "Release $X" button
   - Calls `releasePayment()` with:
     - jobId
     - actor (client address)
     - amount (funded amount)
   - Updates escrow state: "approved" → "released"
   - **Actual USDC transfer happens server-side** (from treasury to freelancer)
   - Job status updated to "completed"

3. **Result:**
   - Freelancer receives payment
   - Contract closes
   - Escrow history updated

---

### 10. CANCELLATION PROCESS
**File:** `src/components/escrow-panel.tsx`

**Available When:**
- Escrow state: "created", "funded", or "in_progress"
- Only client can cancel

**Flow:**
1. **Input:** Cancellation reason (required)
2. **Two Scenarios:**

   **A. No Freelancer Hired (state = "created" or "funded"):**
   - Calls `cancelEscrow()` with hasFreelancer=false
   - Updates state to "cancelled"
   - **Automatic refund** of escrowed funds to client
   - Records cancellation reason

   **B. Freelancer Already Hired (state = "in_progress"):**
   - Calls `cancelEscrow()` with hasFreelancer=true
   - **Opens an appeal automatically**
   - Freelancer can contest the cancellation
   - Escrow frozen until appeal resolved

---

### 11. APPEAL PROCESS
**File:** `src/components/contract-room.tsx`

**Trigger Points:**
1. Client or freelancer clicks "Open Appeal" in contract room
2. Automatic appeal from timeout (if configured)
3. Automatic appeal from cancellation with hired freelancer

**Appeal Types:**
- Non-payment
- Non-delivery
- Scope change
- Quality dispute
- Abandonment
- Endless revisions
- Other

**Flow:**
1. **Opening:**
   - Calls `openAppeal()` with:
     - jobId
     - complainant address
     - appeal type
     - reason
   - Freezes escrow
   - Updates escrow state to include appeal flag
   - Reviewer automatically assigned

2. **Evidence Submission:**
   - Both parties can submit evidence via `addAppealEvidence()`
   - Evidence includes: title, URL, notes
   - All evidence visible in contract room

3. **Reviewer Access:**
   - Admin/reviewer role gains access to contract room
   - Can see full message history
   - Can see all evidence
   - Makes ruling based on evidence

4. **Resolution:**
   - Reviewer releases funds to appropriate party
   - Appeal status updated to "resolved"
   - Escrow released
   - Contract closed

---

### 12. STATE MACHINE SUMMARY

**Escrow States (in order):**
1. **created** → Job posted, not funded
2. **funded** → Escrow locked, applications open
3. **in_progress** → Freelancer hired, work ongoing
4. **submitted** → Work delivered, awaiting review
5. **rejected** → Revision requested (can go back to in_progress)
6. **approved** → Work approved, ready for release
7. **released** → Payment sent, contract closed

**Alternative End States:**
- **cancelled** → Contract cancelled (with/without appeal)
- **appealed** → Dispute opened, frozen until resolution

---

### 13. KEY INTEGRATIONS

**Blockchain (Base Network):**
- USDC escrow deposits
- ERC-20 transfers for funding

**In-App WORK Wallet:**
- Application bonds
- Listing fees
- Gas fees
- All paid from custodial balance

**Smart Contract Features:**
- Contract requirement: applications blocked until escrow funded
- Response deadlines with auto-resolution
- Non-refundable bonds (50% burn, 50% stakers)

---

### 14. NOTIFICATIONS & UPDATES

**Real-time Elements:**
- Contract room polling (15s intervals)
- Faucet info polling (30s intervals)
- Balance queries (30s intervals)

**QueryClient Invalidations:**
- After every escrow action
- After message sent
- After proposal submitted
- Ensures UI stays in sync

---

## ✅ WORKFLOW STATUS: FULLY IMPLEMENTED

All major workflows are present and functional:
- ✓ Job posting with comprehensive form
- ✓ Escrow funding via Base USDC
- ✓ Application bonding system
- ✓ Hiring and freelancer assignment
- ✓ Private contract room messaging
- ✓ Work submission and review cycle
- ✓ Approval and revision flows
- ✓ Payment release mechanism
- ✓ Cancellation with appeal handling
- ✓ Full appeal system with evidence
- ✓ Response deadline enforcement
- ✓ State machine with proper transitions
- ✓ Escrow history tracking

## 🎯 RECOMMENDATIONS

### High Priority:
1. **Add interview/selection phase** before hiring
   - Multi-round proposal system
   - Scheduled video call integration
   - Candidate ranking UI

2. **Milestone-based payments** for larger projects
   - Break budget into milestones
   - Partial escrow releases
   - Progressive payment approval

3. **Time tracking** for hourly contracts
   - Built-in time logger
   - Automated invoicing
   - Hours approval workflow

### Medium Priority:
4. **Enhanced messaging**
   - File upload support (not just URLs)
   - Message reactions
   - Typing indicators
   - Read receipts

5. **Portfolio/work samples** in proposals
   - Attach previous work
   - IPFS integration for files
   - Visual gallery view

6. **Reputation integration**
   - Show reputation badges in proposals
   - Filter by reputation tier
   - Auto-boost high-reputation freelancers

### Low Priority:
7. **Push notifications** for key events
8. **Email digests** for contract activity
9. **Calendar integration** for deadlines
10. **Export contract history** to PDF

---

**Document Generated:** 2026-08-24
**Code Analyzed:** post-job.tsx, jobs.$jobId.tsx, escrow-panel.tsx, contract-room.tsx
