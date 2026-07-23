-- Migration: Create Trust Score System
-- Date: 2026-01-21
-- Description: Tables for organization and freelancer trust scores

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

-- Trust score history for tracking over time
CREATE TABLE IF NOT EXISTS trust_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('organization', 'freelancer')),
    entity_id TEXT NOT NULL, -- organization_id or freelancer_address
    score NUMERIC(5,2) NOT NULL,
    reason TEXT, -- What triggered the score change
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_org_trust_scores_org_id ON organization_trust_scores(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_trust_scores_overall ON organization_trust_scores(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_address ON freelancer_trust_scores(freelancer_address);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_overall ON freelancer_trust_scores(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_trust_scores_level ON freelancer_trust_scores(reputation_level);
CREATE INDEX IF NOT EXISTS idx_trust_score_history_entity ON trust_score_history(entity_type, entity_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_trust_score_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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
