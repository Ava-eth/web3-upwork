-- =====================================================
-- COMBINED MIGRATION FOR WORKCHAIN V1.0
-- Run this entire script in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- MIGRATION 001: Enhance Jobs Table
-- =====================================================

-- Add new columns to jobs table
ALTER TABLE jobs 
ADD COLUMN IF NOT EXISTS contract_type TEXT DEFAULT 'fixed' CHECK (contract_type IN ('fixed', 'hourly')),
ADD COLUMN IF NOT EXISTS job_type TEXT DEFAULT 'freelance',
ADD COLUMN IF NOT EXISTS experience_level TEXT DEFAULT 'mid' CHECK (experience_level IN ('entry', 'mid', 'senior', 'expert')),
ADD COLUMN IF NOT EXISTS location TEXT DEFAULT 'remote' CHECK (location IN ('remote', 'hybrid', 'onsite')),
ADD COLUMN IF NOT EXISTS duration_weeks INTEGER,
ADD COLUMN IF NOT EXISTS hourly_rate_min NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS hourly_rate_max NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USDC',
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organisations(id),
ADD COLUMN IF NOT EXISTS views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS escrow_enabled BOOLEAN DEFAULT FALSE;

-- Make budget_usdc nullable (for hourly contracts)
ALTER TABLE jobs ALTER COLUMN budget_usdc DROP NOT NULL;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_jobs_contract_type ON jobs(contract_type);
CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_jobs_experience_level ON jobs(experience_level);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location);
CREATE INDEX IF NOT EXISTS idx_jobs_organization_id ON jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs(featured) WHERE featured = TRUE;

-- Add comments
COMMENT ON COLUMN jobs.contract_type IS 'Type of contract: fixed (total budget) or hourly (rate range)';
COMMENT ON COLUMN jobs.job_type IS 'Type of engagement: freelance, full-time, dao-contributor, etc.';
COMMENT ON COLUMN jobs.hourly_rate_min IS 'Minimum hourly rate for hourly contracts';
COMMENT ON COLUMN jobs.hourly_rate_max IS 'Maximum hourly rate for hourly contracts';
COMMENT ON COLUMN jobs.views IS 'Number of times job has been viewed';


-- =====================================================
-- MIGRATION 002: Create Trust Score System
-- =====================================================

-- Organization Trust Scores
CREATE TABLE IF NOT EXISTS organization_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organisations(id) ON DELETE CASCADE,
    
    -- Overall score (0-100)
    overall_score NUMERIC(5,2) DEFAULT 50.00 CHECK (overall_score >= 0 AND overall_score <= 100),
    
    -- Factor scores (0-100 each)
    payment_reliability_score NUMERIC(5,2) DEFAULT 50.00,
    responsiveness_score NUMERIC(5,2) DEFAULT 50.00,
    scope_clarity_score NUMERIC(5,2) DEFAULT 50.00,
    professionalism_score NUMERIC(5,2) DEFAULT 50.00,
    
    -- Statistics
    total_contracts_posted INTEGER DEFAULT 0,
    total_contracts_completed INTEGER DEFAULT 0,
    completion_rate NUMERIC(5,2) DEFAULT 0.00,
    average_payment_time_hours NUMERIC(10,2),
    on_time_payment_rate NUMERIC(5,2) DEFAULT 100.00,
    
    -- Dispute tracking
    appeals_filed_against INTEGER DEFAULT 0,
    appeals_won INTEGER DEFAULT 0,
    appeals_lost INTEGER DEFAULT 0,
    
    -- Reviews
    average_rating NUMERIC(3,2) DEFAULT 0.00 CHECK (average_rating >= 0 AND average_rating <= 5),
    total_reviews INTEGER DEFAULT 0,
    
    -- Behavioral metrics
    response_time_hours NUMERIC(10,2),
    repeat_hire_percentage NUMERIC(5,2) DEFAULT 0.00,
    scope_creep_incidents INTEGER DEFAULT 0,
    ghosting_incidents INTEGER DEFAULT 0,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id)
);

-- Freelancer Trust Scores
CREATE TABLE IF NOT EXISTS freelancer_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    freelancer_address TEXT NOT NULL,
    
    -- Overall score (0-100)
    overall_score NUMERIC(5,2) DEFAULT 50.00 CHECK (overall_score >= 0 AND overall_score <= 100),
    
    -- Factor scores (0-100 each)
    delivery_quality_score NUMERIC(5,2) DEFAULT 50.00,
    communication_score NUMERIC(5,2) DEFAULT 50.00,
    timeliness_score NUMERIC(5,2) DEFAULT 50.00,
    professionalism_score NUMERIC(5,2) DEFAULT 50.00,
    
    -- Statistics
    jobs_completed INTEGER DEFAULT 0,
    total_earned_usdc NUMERIC(20,2) DEFAULT 0.00,
    completion_rate NUMERIC(5,2) DEFAULT 100.00,
    on_time_delivery_rate NUMERIC(5,2) DEFAULT 100.00,
    
    -- Dispute tracking
    appeals_filed INTEGER DEFAULT 0,
    appeals_won INTEGER DEFAULT 0,
    appeals_lost INTEGER DEFAULT 0,
    
    -- Reviews
    average_rating NUMERIC(3,2) DEFAULT 0.00 CHECK (average_rating >= 0 AND average_rating <= 5),
    total_reviews INTEGER DEFAULT 0,
    
    -- Behavioral metrics
    response_time_hours NUMERIC(10,2),
    contract_abandonment_count INTEGER DEFAULT 0,
    
    -- Reputation level
    reputation_level TEXT DEFAULT 'newcomer' CHECK (reputation_level IN ('newcomer', 'rising', 'established', 'expert', 'elite')),
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(freelancer_address)
);

-- Trust score history
CREATE TABLE IF NOT EXISTS trust_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('organization', 'freelancer')),
    entity_id TEXT NOT NULL,
    score NUMERIC(5,2) NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_org_trust_scores_org_id ON organization_trust_scores(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_trust_scores_overall ON organization_trust_scores(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_address ON freelancer_trust_scores(freelancer_address);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_overall ON freelancer_trust_scores(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_level ON freelancer_trust_scores(reputation_level);
CREATE INDEX IF NOT EXISTS idx_trust_score_history_entity ON trust_score_history(entity_type, entity_id);

-- Trigger function for updated_at
CREATE OR REPLACE FUNCTION update_trust_score_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_org_trust_score_timestamp
    BEFORE UPDATE ON organization_trust_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

CREATE TRIGGER update_freelancer_trust_score_timestamp
    BEFORE UPDATE ON freelancer_trust_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

-- Comments
COMMENT ON TABLE organization_trust_scores IS 'Trust scores for organizations/companies posting jobs';
COMMENT ON TABLE freelancer_trust_scores IS 'Trust scores for freelancers performing work';
COMMENT ON TABLE trust_score_history IS 'Historical record of trust score changes';


-- =====================================================
-- MIGRATION 003: Create Reviews & Milestones
-- =====================================================

-- Milestones Table
CREATE TABLE IF NOT EXISTS milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    
    -- Milestone details
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    amount_usdc NUMERIC(20,2) NOT NULL CHECK (amount_usdc > 0),
    deadline TIMESTAMPTZ,
    order_index INTEGER NOT NULL DEFAULT 0,
    
    -- Status tracking
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'submitted', 'revision_requested', 'approved', 'paid')),
    
    -- Submission
    submitted_at TIMESTAMPTZ,
    submission_notes TEXT,
    submission_files JSONB DEFAULT '[]'::jsonb,
    
    -- Approval/Payment
    approved_at TIMESTAMPTZ,
    approved_by TEXT,
    approval_notes TEXT,
    paid_at TIMESTAMPTZ,
    payment_tx_hash TEXT,
    
    -- Revision tracking
    revision_count INTEGER DEFAULT 0,
    revision_notes TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    
    -- Reviewer and reviewee
    reviewer_address TEXT NOT NULL,
    reviewee_address TEXT NOT NULL,
    reviewer_type TEXT NOT NULL CHECK (reviewer_type IN ('client', 'freelancer')),
    
    -- Rating (1-5)
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    
    -- Review content
    title TEXT,
    comment TEXT NOT NULL,
    
    -- Category ratings (optional, 1-5 each)
    quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
    communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
    timeliness_rating INTEGER CHECK (timeliness_rating >= 1 AND timeliness_rating <= 5),
    professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5),
    
    -- Metadata
    would_work_again BOOLEAN,
    is_public BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT FALSE,
    
    -- Response from reviewee
    response TEXT,
    response_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(job_id, reviewer_address)
);

-- Verifications Table
CREATE TABLE IF NOT EXISTS verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_address TEXT NOT NULL,
    
    -- Verification type
    verification_type TEXT NOT NULL CHECK (verification_type IN ('github', 'ens', 'email', 'phone', 'kyc', 'identity', 'developer', 'company')),
    
    -- Verification data
    verified BOOLEAN DEFAULT FALSE,
    verification_data JSONB DEFAULT '{}'::jsonb,
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    -- Provider info
    provider TEXT,
    provider_id TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_address, verification_type)
);

-- Portfolio Items
CREATE TABLE IF NOT EXISTS portfolio_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    freelancer_address TEXT NOT NULL,
    
    -- Item details
    title TEXT NOT NULL,
    description TEXT,
    project_type TEXT,
    
    -- Media
    thumbnail_url TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    videos JSONB DEFAULT '[]'::jsonb,
    
    -- Links
    live_url TEXT,
    github_url TEXT,
    case_study_url TEXT,
    
    -- Verification
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by TEXT,
    verified_at TIMESTAMPTZ,
    
    -- Tags
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    skills_used TEXT[] DEFAULT ARRAY[]::TEXT[],
    
    -- Display
    is_featured BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_milestones_job_id ON milestones(job_id);
CREATE INDEX IF NOT EXISTS idx_milestones_status ON milestones(status);
CREATE INDEX IF NOT EXISTS idx_reviews_job_id ON reviews(job_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_address);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_address);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_address ON verifications(user_address);
CREATE INDEX IF NOT EXISTS idx_verifications_type ON verifications(verification_type);
CREATE INDEX IF NOT EXISTS idx_portfolio_freelancer ON portfolio_items(freelancer_address);

-- Triggers
CREATE TRIGGER update_milestones_timestamp
    BEFORE UPDATE ON milestones
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

CREATE TRIGGER update_reviews_timestamp
    BEFORE UPDATE ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

CREATE TRIGGER update_verifications_timestamp
    BEFORE UPDATE ON verifications
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

CREATE TRIGGER update_portfolio_timestamp
    BEFORE UPDATE ON portfolio_items
    FOR EACH ROW
    EXECUTE FUNCTION update_trust_score_timestamp();

-- Comments
COMMENT ON TABLE milestones IS 'Project milestones with escrow payment releases';
COMMENT ON TABLE reviews IS 'Two-way review system (clients review freelancers AND vice versa)';
COMMENT ON TABLE verifications IS 'User identity and credential verifications';
COMMENT ON TABLE portfolio_items IS 'Freelancer portfolio showcasing past work';


-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Verify tables were created
SELECT 
    'Migration completed successfully!' as status,
    COUNT(*) as new_tables_created
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'organization_trust_scores',
    'freelancer_trust_scores', 
    'trust_score_history',
    'milestones',
    'reviews',
    'verifications',
    'portfolio_items'
);
