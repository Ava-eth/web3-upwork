-- Add new job types and features for comprehensive Web3 hiring infrastructure
-- This migration expands beyond simple freelance to include:
-- Full-time jobs, DAO roles, grants, bounties, campaigns, advisory positions, etc.

-- Update job types
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS job_type VARCHAR(50) DEFAULT 'freelance';
COMMENT ON COLUMN jobs.job_type IS 'freelance, full-time, part-time, dao-contributor, grant, bounty, hackathon, ambassador, kol-campaign, advisory, quest';

-- Add compensation structure
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS compensation_type VARCHAR(50) DEFAULT 'usdc';
COMMENT ON COLUMN jobs.compensation_type IS 'usdc, eth, mixed, token, equity, fiat';

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_range_min INTEGER;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_range_max INTEGER;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_salary_public BOOLEAN DEFAULT true;

-- Add remote/location preferences
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS location_type VARCHAR(30) DEFAULT 'remote';
COMMENT ON COLUMN jobs.location_type IS 'remote, hybrid, onsite, anywhere';

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS location_preference VARCHAR(255);

-- Add experience level
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level VARCHAR(30);
COMMENT ON COLUMN jobs.experience_level IS 'entry, mid, senior, lead, principal';

-- Add duration for contract work
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS duration_weeks INTEGER;
COMMENT ON COLUMN jobs.duration_weeks IS 'Expected duration in weeks for contracts/projects';

-- Add verification/trust features
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company_verified BOOLEAN DEFAULT false;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS escrow_enabled BOOLEAN DEFAULT false;

-- Expand profiles with verification and portfolio features
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS github_username VARCHAR(255);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS twitter_handle VARCHAR(255);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ens_name VARCHAR(255);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS discord_handle VARCHAR(255);

-- Verification badges
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verified_developer BOOLEAN DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verified_identity BOOLEAN DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS kyc_completed BOOLEAN DEFAULT false;

-- Reputation metrics (foundation for on-chain reputation)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS reputation_score INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS jobs_completed INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS total_earned_usd DECIMAL(15,2) DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS success_rate DECIMAL(5,2) DEFAULT 100.00;

-- Portfolio links
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_links JSONB DEFAULT '[]'::jsonb;
COMMENT ON COLUMN profiles.portfolio_links IS 'Array of {type: "github|gitcoin|galxe|taskon|website", url: "..."}';

-- Company/Organization profiles (for verified companies)
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(42) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    website VARCHAR(255),
    logo_url VARCHAR(500),
    industry VARCHAR(100),
    company_size VARCHAR(50),
    
    -- Verification
    verified BOOLEAN DEFAULT false,
    kyc_completed BOOLEAN DEFAULT false,
    verification_date TIMESTAMPTZ,
    
    -- Trust score
    trust_score INTEGER DEFAULT 0,
    jobs_posted INTEGER DEFAULT 0,
    avg_payment_time_days DECIMAL(8,2),
    payment_success_rate DECIMAL(5,2) DEFAULT 100.00,
    
    -- Social links
    twitter_handle VARCHAR(255),
    discord_server VARCHAR(500),
    github_org VARCHAR(255),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organizations_wallet ON organizations(wallet_address);
CREATE INDEX IF NOT EXISTS idx_organizations_verified ON organizations(verified);

-- Milestones for escrow-based projects
CREATE TABLE IF NOT EXISTS milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    proposal_id UUID REFERENCES proposals(id) ON DELETE CASCADE,
    
    title VARCHAR(255) NOT NULL,
    description TEXT,
    amount_usdc DECIMAL(15,2) NOT NULL,
    
    status VARCHAR(30) DEFAULT 'pending',
    -- pending, in_progress, submitted, approved, disputed, paid
    
    due_date DATE,
    completed_date TIMESTAMPTZ,
    approved_date TIMESTAMPTZ,
    paid_date TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_milestones_job ON milestones(job_id);
CREATE INDEX IF NOT EXISTS idx_milestones_proposal ON milestones(proposal_id);
CREATE INDEX IF NOT EXISTS idx_milestones_status ON milestones(status);

-- Reviews and ratings
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES jobs(id),
    reviewer_address VARCHAR(42) NOT NULL,
    reviewee_address VARCHAR(42) NOT NULL,
    
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    
    -- Review dimensions
    communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
    quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
    timeliness_rating INTEGER CHECK (timeliness_rating >= 1 AND timeliness_rating <= 5),
    
    review_type VARCHAR(30) NOT NULL,
    -- client-to-freelancer, freelancer-to-client
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_job ON reviews(job_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_address);
CREATE INDEX IF NOT EXISTS idx_reviews_type ON reviews(review_type);

-- Create updated_at trigger for organizations
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON milestones
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add some sample data comments
COMMENT ON TABLE organizations IS 'Verified companies, DAOs, and protocols that post jobs';
COMMENT ON TABLE milestones IS 'Milestone-based payment structure for escrow projects';
COMMENT ON TABLE reviews IS 'Two-way reviews: companies rate freelancers and vice versa';
