-- Migration: Create Reviews and Milestones Tables
-- Date: 2026-01-21
-- Description: Support for project milestones and two-way reviews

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
    submission_files JSONB DEFAULT '[]'::jsonb, -- Array of IPFS hashes or URLs
    
    -- Approval/Payment
    approved_at TIMESTAMPTZ,
    approved_by TEXT, -- client wallet address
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

-- Reviews Table (Two-way: client reviews freelancer AND freelancer reviews client)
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
    is_verified BOOLEAN DEFAULT FALSE, -- Verified if job completed with escrow
    
    -- Response from reviewee
    response TEXT,
    response_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure one review per person per job
    UNIQUE(job_id, reviewer_address)
);

-- Verifications Table (GitHub, ENS, KYC, etc.)
CREATE TABLE IF NOT EXISTS verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_address TEXT NOT NULL,
    
    -- Verification type
    verification_type TEXT NOT NULL CHECK (verification_type IN ('github', 'ens', 'email', 'phone', 'kyc', 'identity', 'developer', 'company')),
    
    -- Verification data
    verified BOOLEAN DEFAULT FALSE,
    verification_data JSONB DEFAULT '{}'::jsonb, -- Type-specific data
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    -- Provider info
    provider TEXT, -- e.g., 'github_oauth', 'ens_resolver', 'civic', 'stripe_identity'
    provider_id TEXT, -- External ID from provider
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_address, verification_type)
);

-- Portfolio Items (showcasing past work)
CREATE TABLE IF NOT EXISTS portfolio_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    freelancer_address TEXT NOT NULL,
    
    -- Item details
    title TEXT NOT NULL,
    description TEXT,
    project_type TEXT, -- 'smart_contract', 'dapp', 'audit', 'design', etc.
    
    -- Media
    thumbnail_url TEXT,
    images JSONB DEFAULT '[]'::jsonb, -- Array of image URLs
    videos JSONB DEFAULT '[]'::jsonb, -- Array of video URLs
    
    -- Links
    live_url TEXT,
    github_url TEXT,
    case_study_url TEXT,
    
    -- Verification
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by TEXT, -- Admin or system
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

-- Triggers for updated_at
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
