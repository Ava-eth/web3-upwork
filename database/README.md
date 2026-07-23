# WorkChain Database Migrations

This directory contains SQL migration scripts for the WorkChain platform database.

## Running Migrations

### Via Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the migration SQL
5. Run the query

### Order of Execution

Run migrations in numerical order:

```
001_enhance_jobs_table.sql       - Add job type, contract type, hourly rates
002_create_trust_scores.sql       - Create trust score tables
003_create_reviews_milestones.sql - Create reviews, milestones, verifications
```

### Via Supabase CLI (if installed)

```bash
# Initialize migrations (first time)
supabase db init

# Create new migration
supabase migration new migration_name

# Apply migrations
supabase db push

# Reset database (⚠️ DESTRUCTIVE)
supabase db reset
```

## Migration Files

### 001_enhance_jobs_table.sql
**Purpose**: Upgrade jobs table to support WorkChain v1.0 specifications

**Changes**:
- Add `contract_type` (fixed | hourly)
- Add `job_type` (freelance, full-time, dao-contributor, etc.)
- Add `experience_level` (entry, mid, senior, expert)
- Add `location` (remote, hybrid, onsite)
- Add `duration_weeks`
- Add `hourly_rate_min` and `hourly_rate_max`
- Add `currency` (USDC, USDT, ETH, DAI)
- Add `organization_id` reference
- Add `views` counter
- Add `featured` flag
- Add `escrow_enabled` flag
- Make `budget_usdc` nullable (for hourly contracts)

**Indexes**: Contract type, job type, experience level, location, organization

---

### 002_create_trust_scores.sql
**Purpose**: Implement organization and freelancer trust scoring system

**Tables Created**:

#### `organization_trust_scores`
Tracks reputation scores for companies/organizations:
- Overall score (0-100)
- Factor scores (payment reliability, responsiveness, scope clarity, professionalism)
- Statistics (contracts posted/completed, payment times, rates)
- Appeal tracking (filed against, won, lost)
- Reviews (average rating, total count)
- Behavioral metrics (response time, repeat hires, scope creep, ghosting)

#### `freelancer_trust_scores`
Tracks reputation scores for freelancers:
- Overall score (0-100)
- Factor scores (delivery quality, communication, timeliness, professionalism)
- Statistics (jobs completed, earnings, rates)
- Appeal tracking
- Reviews
- Reputation level (newcomer → rising → established → expert → elite)

#### `trust_score_history`
Logs all score changes over time for transparency

**Triggers**: Auto-update `updated_at` timestamps

---

### 003_create_reviews_milestones.sql
**Purpose**: Add milestone-based payments and two-way review system

**Tables Created**:

#### `milestones`
Milestone-based payment releases:
- Title, description, amount
- Order and deadline
- Status (pending → in_progress → submitted → approved → paid)
- Submission details (notes, files)
- Approval tracking
- Revision management
- Payment transaction hash

#### `reviews`
Two-way reviews (clients review freelancers AND vice versa):
- Overall rating (1-5)
- Category ratings (quality, communication, timeliness, professionalism)
- Comments and title
- Public/private flag
- Verified badge (if escrow used)
- Response capability

#### `verifications`
Identity and credential verifications:
- Types: github, ens, email, phone, kyc, identity, developer, company
- Verification status and expiry
- Provider information
- Type-specific data (JSON)

#### `portfolio_items`
Freelancer work showcase:
- Title, description, type
- Media (thumbnails, images, videos)
- Links (live, GitHub, case study)
- Verification status
- Tags and skills
- Display order and featured flag

---

## Schema Overview

```
jobs (enhanced)
├── Basic info (title, description, tags)
├── Contract details (type, job type, experience, location, duration)
├── Compensation (budget OR hourly rates, currency)
├── Organization link
└── Tracking (views, status, featured)

milestones
└── job_id → jobs

reviews
└── job_id → jobs

organization_trust_scores
└── organization_id → organisations

freelancer_trust_scores
└── freelancer_address (wallet)

trust_score_history
└── Tracks all score changes

verifications
└── user_address (wallet)

portfolio_items
└── freelancer_address (wallet)
```

## Important Notes

### Backward Compatibility
- Existing `jobs` rows will get default values for new columns
- `budget_usdc` can now be NULL (for hourly contracts)
- All new tables are independent and don't affect existing functionality

### RLS (Row Level Security)
**⚠️ TODO**: Add RLS policies for:
- Users can only update their own trust scores (read-only from user perspective)
- Users can only verify their own profile
- Reviews visible based on `is_public` flag
- Milestones visible to job participants only

### Example RLS Policies

```sql
-- Reviews: Public reviews visible to all, private only to participants
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reviews are visible to all" ON reviews
    FOR SELECT USING (is_public = TRUE);

CREATE POLICY "Private reviews visible to participants" ON reviews
    FOR SELECT USING (
        reviewer_address = current_user_address() OR 
        reviewee_address = current_user_address()
    );

-- Trust scores: Read-only for users
ALTER TABLE organization_trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancer_trust_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trust scores are publicly readable" ON organization_trust_scores
    FOR SELECT USING (TRUE);

CREATE POLICY "Trust scores are publicly readable" ON freelancer_trust_scores
    FOR SELECT USING (TRUE);

-- Only system/admin can update scores
CREATE POLICY "Only admins can update trust scores" ON organization_trust_scores
    FOR UPDATE USING (is_admin(current_user_address()));
```

## Data Integrity

### Constraints
- All scores are 0-100 with 2 decimal places
- Ratings are 1-5 integers
- Enum fields use CHECK constraints
- Foreign keys ensure referential integrity

### Triggers
- Auto-update `updated_at` on all tables
- (TODO) Auto-recalculate trust scores on review submission
- (TODO) Auto-update reputation level based on jobs completed

## Testing Migrations

```sql
-- Test fixed price job
INSERT INTO jobs (
    client_address, title, description,
    budget_usdc, currency, contract_type, job_type,
    tags
) VALUES (
    '0x1234...', 'Smart Contract Audit',
    'Need security audit for ERC-4626 vault',
    5000, 'USDC', 'fixed', 'freelance',
    ARRAY['Solidity', 'Security', 'DeFi']
);

-- Test hourly contract job
INSERT INTO jobs (
    client_address, title, description,
    hourly_rate_min, hourly_rate_max, currency,
    contract_type, job_type, tags
) VALUES (
    '0x1234...', 'Full-time Solidity Developer',
    'Looking for experienced Solidity developer',
    75, 150, 'USDC', 'hourly', 'full-time',
    ARRAY['Solidity', 'Hardhat', 'OpenZeppelin']
);

-- Test trust score
INSERT INTO freelancer_trust_scores (
    freelancer_address, overall_score,
    jobs_completed, reputation_level
) VALUES (
    '0x5678...', 85.50, 23, 'established'
);
```

## Rollback

To rollback migrations:

```sql
-- Rollback 003
DROP TABLE IF EXISTS portfolio_items CASCADE;
DROP TABLE IF EXISTS verifications CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS milestones CASCADE;

-- Rollback 002
DROP TABLE IF NOT EXISTS trust_score_history CASCADE;
DROP TABLE IF EXISTS freelancer_trust_scores CASCADE;
DROP TABLE IF EXISTS organization_trust_scores CASCADE;
DROP FUNCTION IF EXISTS update_trust_score_timestamp CASCADE;

-- Rollback 001
ALTER TABLE jobs 
DROP COLUMN IF EXISTS contract_type,
DROP COLUMN IF EXISTS job_type,
DROP COLUMN IF EXISTS experience_level,
DROP COLUMN IF EXISTS location,
DROP COLUMN IF EXISTS duration_weeks,
DROP COLUMN IF EXISTS hourly_rate_min,
DROP COLUMN IF EXISTS hourly_rate_max,
DROP COLUMN IF EXISTS currency,
DROP COLUMN IF EXISTS organization_id,
DROP COLUMN IF EXISTS views,
DROP COLUMN IF EXISTS featured,
DROP COLUMN IF EXISTS escrow_enabled;

-- Restore NOT NULL on budget_usdc
ALTER TABLE jobs ALTER COLUMN budget_usdc SET NOT NULL;
```

## Next Steps

After running migrations:

1. **Update Supabase Types**: Regenerate TypeScript types
   ```bash
   npm run generate-types
   ```

2. **Add RLS Policies**: Implement row-level security

3. **Test API Endpoints**: Verify all CRUD operations work

4. **Update Frontend**: Use new fields in UI components

5. **Write Trust Score Logic**: Implement calculation algorithms

6. **Add Verification Flows**: GitHub OAuth, ENS resolution, etc.

---

**Last Updated**: January 21, 2026  
**Migration Version**: v1.0.0
