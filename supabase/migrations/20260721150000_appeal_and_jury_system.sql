-- Appeal and Jury System for Decentralized Dispute Resolution
-- This implements the three-layer contract system foundation in the database

-- ============================================
-- APPEALS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS appeals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL, -- Links to on-chain employment contract
    job_id UUID REFERENCES jobs(id),
    
    -- Parties
    appellant_address VARCHAR(42) NOT NULL,
    respondent_address VARCHAR(42) NOT NULL,
    
    -- Appeal details
    appeal_type VARCHAR(50) NOT NULL,
    -- non_payment, non_delivery, scope_change, quality_dispute, plagiarism,
    -- abandonment, endless_revisions, other
    
    reason TEXT NOT NULL,
    evidence_ipfs_hash VARCHAR(255), -- IPFS hash of evidence bundle
    
    -- Status tracking
    status VARCHAR(30) DEFAULT 'open',
    -- open, evidence_collection, ai_review, ai_proposal, jury_selection,
    -- jury_review, voting, resolved, executed
    
    -- Timestamps
    opened_at TIMESTAMPTZ DEFAULT NOW(),
    evidence_period_end TIMESTAMPTZ,
    ai_review_completed_at TIMESTAMPTZ,
    jury_selected_at TIMESTAMPTZ,
    voting_started_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    executed_at TIMESTAMPTZ,
    
    -- Appeal fee
    appeal_fee_amount DECIMAL(15,2),
    appeal_fee_token VARCHAR(20) DEFAULT 'USDC',
    appeal_fee_returned BOOLEAN DEFAULT false,
    
    -- AI analysis (optional)
    ai_analysis_ipfs_hash VARCHAR(255),
    ai_proposed_resolution JSONB,
    ai_confidence_score DECIMAL(5,2), -- 0-100
    ai_resolution_accepted BOOLEAN,
    
    -- Final resolution
    resolution_client_refund_percent DECIMAL(5,2), -- e.g., 50.00 = 50%
    resolution_freelancer_payment_percent DECIMAL(5,2),
    resolution_platform_retain_percent DECIMAL(5,2),
    resolution_rationale TEXT,
    resolution_executed BOOLEAN DEFAULT false,
    
    -- Blockchain
    blockchain_network VARCHAR(50), -- mainnet, polygon, arbitrum, etc.
    contract_address VARCHAR(42),
    appeal_tx_hash VARCHAR(66),
    resolution_tx_hash VARCHAR(66),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appeals_job ON appeals(job_id);
CREATE INDEX idx_appeals_appellant ON appeals(appellant_address);
CREATE INDEX idx_appeals_status ON appeals(status);
CREATE INDEX idx_appeals_opened_at ON appeals(opened_at);
CREATE INDEX idx_appeals_contract ON appeals(contract_id);

COMMENT ON TABLE appeals IS 'Dispute resolution cases opened by either party';
COMMENT ON COLUMN appeals.appeal_type IS 'Type of dispute: non_payment, non_delivery, scope_change, quality_dispute, plagiarism, abandonment, endless_revisions, other';

-- ============================================
-- APPEAL EVIDENCE TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS appeal_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appeal_id UUID NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
    
    submitter_address VARCHAR(42) NOT NULL,
    evidence_type VARCHAR(50) NOT NULL,
    -- chat_logs, files, github_commits, milestone_history, 
    -- wallet_transactions, screenshots, videos, other
    
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Storage
    ipfs_hash VARCHAR(255), -- IPFS hash of evidence file
    external_url VARCHAR(500), -- GitHub, Google Drive, etc.
    
    -- Metadata
    file_size_bytes BIGINT,
    mime_type VARCHAR(100),
    
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    verified BOOLEAN DEFAULT false, -- Platform verified authenticity
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_evidence_appeal ON appeal_evidence(appeal_id);
CREATE INDEX idx_evidence_submitter ON appeal_evidence(submitter_address);
CREATE INDEX idx_evidence_type ON appeal_evidence(evidence_type);

COMMENT ON TABLE appeal_evidence IS 'Evidence submitted during appeal process';

-- ============================================
-- JURORS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS jurors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(42) NOT NULL UNIQUE,
    
    -- Eligibility
    reputation_score INTEGER DEFAULT 0,
    verified_identity BOOLEAN DEFAULT false,
    contracts_completed INTEGER DEFAULT 0,
    successful_jury_votes INTEGER DEFAULT 0,
    total_jury_votes INTEGER DEFAULT 0,
    
    -- Staking (optional)
    staked_amount DECIMAL(15,2) DEFAULT 0,
    staked_token VARCHAR(20),
    
    -- Status
    active BOOLEAN DEFAULT true,
    banned BOOLEAN DEFAULT false,
    ban_reason TEXT,
    
    -- Performance metrics
    accuracy_rate DECIMAL(5,2), -- How often they vote with majority
    avg_response_time_hours DECIMAL(8,2),
    total_rewards_earned DECIMAL(15,2) DEFAULT 0,
    
    -- Availability
    available_for_cases BOOLEAN DEFAULT true,
    max_concurrent_cases INTEGER DEFAULT 3,
    current_active_cases INTEGER DEFAULT 0,
    
    -- Profile
    bio TEXT,
    expertise_areas TEXT[], -- Solidity, DeFi, Design, etc.
    languages TEXT[], -- en, es, zh, etc.
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_active_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_jurors_wallet ON jurors(wallet_address);
CREATE INDEX idx_jurors_active ON jurors(active);
CREATE INDEX idx_jurors_available ON jurors(available_for_cases);
CREATE INDEX idx_jurors_reputation ON jurors(reputation_score);

COMMENT ON TABLE jurors IS 'Qualified community members who can serve on juries';

-- ============================================
-- JURY ASSIGNMENTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS jury_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appeal_id UUID NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
    juror_id UUID NOT NULL REFERENCES jurors(id),
    
    -- Assignment
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    assignment_method VARCHAR(30), -- random, expertise_match, reputation_based
    
    -- Status
    status VARCHAR(30) DEFAULT 'assigned',
    -- assigned, accepted, reviewing, voted, completed, recused
    
    accepted_at TIMESTAMPTZ,
    recusal_reason TEXT, -- Conflict of interest
    
    -- Review tracking
    evidence_reviewed BOOLEAN DEFAULT false,
    time_spent_minutes INTEGER,
    
    -- Vote
    vote_decision VARCHAR(30),
    -- favor_freelancer, favor_client, split, abstain
    
    vote_reasoning TEXT,
    vote_confidence INTEGER CHECK (vote_confidence >= 1 AND vote_confidence <= 100),
    voted_at TIMESTAMPTZ,
    
    -- Rewards
    reward_amount DECIMAL(15,2),
    reward_token VARCHAR(20),
    reward_paid BOOLEAN DEFAULT false,
    reward_tx_hash VARCHAR(66),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_jury_appeal ON jury_assignments(appeal_id);
CREATE INDEX idx_jury_juror ON jury_assignments(juror_id);
CREATE INDEX idx_jury_status ON jury_assignments(status);

CREATE UNIQUE INDEX idx_jury_unique_assignment ON jury_assignments(appeal_id, juror_id);

COMMENT ON TABLE jury_assignments IS 'Jurors assigned to specific appeal cases';

-- ============================================
-- REPUTATION HISTORY TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS reputation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(42) NOT NULL,
    
    -- Event details
    event_type VARCHAR(50) NOT NULL,
    -- contract_completed, appeal_won, appeal_lost, late_delivery,
    -- abandonment, fraud, excellent_review, poor_review, jury_accuracy, etc.
    
    points_change INTEGER NOT NULL, -- Can be positive or negative
    previous_score INTEGER NOT NULL,
    new_score INTEGER NOT NULL,
    
    -- Context
    related_job_id UUID REFERENCES jobs(id),
    related_appeal_id UUID REFERENCES appeals(id),
    related_review_id UUID REFERENCES reviews(id),
    
    description TEXT,
    metadata JSONB, -- Additional context
    
    -- Blockchain
    on_chain BOOLEAN DEFAULT false,
    tx_hash VARCHAR(66),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reputation_wallet ON reputation_history(wallet_address);
CREATE INDEX idx_reputation_event ON reputation_history(event_type);
CREATE INDEX idx_reputation_created ON reputation_history(created_at);

COMMENT ON TABLE reputation_history IS 'Complete history of reputation score changes';

-- ============================================
-- COMPANY TRUST SCORES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS company_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    wallet_address VARCHAR(42) NOT NULL UNIQUE,
    
    -- Overall score (0-100)
    trust_score INTEGER DEFAULT 50,
    
    -- Component scores
    payment_reliability_score INTEGER DEFAULT 50, -- 0-100
    communication_score INTEGER DEFAULT 50,
    scope_clarity_score INTEGER DEFAULT 50,
    professionalism_score INTEGER DEFAULT 50,
    
    -- Metrics
    total_contracts INTEGER DEFAULT 0,
    completed_contracts INTEGER DEFAULT 0,
    cancelled_contracts INTEGER DEFAULT 0,
    
    avg_payment_time_days DECIMAL(8,2),
    on_time_payment_rate DECIMAL(5,2), -- Percentage
    
    appeals_filed_against INTEGER DEFAULT 0,
    appeals_won INTEGER DEFAULT 0,
    appeals_lost INTEGER DEFAULT 0,
    
    avg_contract_value DECIMAL(15,2),
    total_paid_out DECIMAL(15,2) DEFAULT 0,
    
    repeat_hire_rate DECIMAL(5,2), -- Percentage
    avg_review_rating DECIMAL(3,2), -- 1.00-5.00
    total_reviews INTEGER DEFAULT 0,
    
    -- Red flags
    payment_disputes INTEGER DEFAULT 0,
    scope_creep_incidents INTEGER DEFAULT 0,
    ghosting_incidents INTEGER DEFAULT 0,
    
    last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trust_org ON company_trust_scores(organization_id);
CREATE INDEX idx_trust_wallet ON company_trust_scores(wallet_address);
CREATE INDEX idx_trust_score ON company_trust_scores(trust_score);

COMMENT ON TABLE company_trust_scores IS 'Comprehensive trust metrics for companies/clients';

-- ============================================
-- AI DISPUTE ANALYSIS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS ai_dispute_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appeal_id UUID NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
    
    -- Analysis
    model_version VARCHAR(50), -- GPT-4, Claude-3, custom, etc.
    analysis_started_at TIMESTAMPTZ DEFAULT NOW(),
    analysis_completed_at TIMESTAMPTZ,
    
    -- Contract analysis
    contract_scope_clarity_score INTEGER, -- 0-100
    deliverables_match_score INTEGER, -- 0-100
    timeline_adherence_score INTEGER, -- 0-100
    
    -- Evidence analysis
    evidence_quality_score INTEGER, -- 0-100
    evidence_consistency_score INTEGER, -- 0-100
    total_evidence_items INTEGER,
    
    -- Party behavior analysis
    client_behavior_score INTEGER, -- 0-100
    freelancer_behavior_score INTEGER, -- 0-100
    communication_quality_score INTEGER, -- 0-100
    
    -- Historical context
    client_past_appeals INTEGER,
    freelancer_past_appeals INTEGER,
    similar_case_outcomes JSONB,
    
    -- Recommendation
    recommended_decision VARCHAR(30),
    -- favor_freelancer, favor_client, split, needs_human_review
    
    confidence_score INTEGER CHECK (confidence_score >= 0 AND confidence_score <= 100),
    confidence_reasoning TEXT,
    
    -- Split recommendation (if applicable)
    recommended_client_refund_percent DECIMAL(5,2),
    recommended_freelancer_payment_percent DECIMAL(5,2),
    
    reasoning_summary TEXT,
    detailed_analysis_ipfs_hash VARCHAR(255),
    
    -- Outcome tracking
    human_jury_decision VARCHAR(30), -- If it went to human jury
    ai_was_correct BOOLEAN, -- Did jury agree with AI?
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_appeal ON ai_dispute_analysis(appeal_id);
CREATE INDEX idx_ai_confidence ON ai_dispute_analysis(confidence_score);
CREATE INDEX idx_ai_decision ON ai_dispute_analysis(recommended_decision);

COMMENT ON TABLE ai_dispute_analysis IS 'AI-powered analysis of dispute cases before human review';

-- ============================================
-- TRIGGERS
-- ============================================

-- Update timestamps
CREATE TRIGGER update_appeals_updated_at BEFORE UPDATE ON appeals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jurors_updated_at BEFORE UPDATE ON jurors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jury_assignments_updated_at BEFORE UPDATE ON jury_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_trust_scores_updated_at BEFORE UPDATE ON company_trust_scores
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTIONS
-- ============================================

-- Calculate trust score based on metrics
CREATE OR REPLACE FUNCTION calculate_company_trust_score(company_wallet VARCHAR)
RETURNS INTEGER AS $$
DECLARE
    score INTEGER := 50; -- Start at neutral
    payment_rate DECIMAL;
    appeal_ratio DECIMAL;
    review_avg DECIMAL;
BEGIN
    SELECT 
        on_time_payment_rate,
        CASE 
            WHEN appeals_filed_against > 0 
            THEN (appeals_won::DECIMAL / appeals_filed_against::DECIMAL) 
            ELSE 1.0 
        END,
        avg_review_rating
    INTO payment_rate, appeal_ratio, review_avg
    FROM company_trust_scores
    WHERE wallet_address = company_wallet;
    
    -- Payment reliability (+/- 30 points)
    IF payment_rate >= 95 THEN score := score + 30;
    ELSIF payment_rate >= 85 THEN score := score + 20;
    ELSIF payment_rate >= 75 THEN score := score + 10;
    ELSIF payment_rate < 50 THEN score := score - 30;
    END IF;
    
    -- Appeal history (+/- 25 points)
    IF appeal_ratio >= 0.8 THEN score := score + 25;
    ELSIF appeal_ratio >= 0.5 THEN score := score + 10;
    ELSIF appeal_ratio < 0.3 THEN score := score - 25;
    END IF;
    
    -- Review ratings (+/- 25 points)
    IF review_avg >= 4.5 THEN score := score + 25;
    ELSIF review_avg >= 4.0 THEN score := score + 15;
    ELSIF review_avg >= 3.5 THEN score := score + 5;
    ELSIF review_avg < 3.0 THEN score := score - 25;
    END IF;
    
    -- Cap score between 0-100
    IF score > 100 THEN score := 100; END IF;
    IF score < 0 THEN score := 0; END IF;
    
    RETURN score;
END;
$$ LANGUAGE plpgsql;

-- Get qualified jurors for an appeal
CREATE OR REPLACE FUNCTION get_qualified_jurors(
    min_reputation INTEGER DEFAULT 500,
    min_completed INTEGER DEFAULT 10,
    limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
    juror_id UUID,
    wallet_address VARCHAR,
    reputation_score INTEGER,
    accuracy_rate DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        id,
        jurors.wallet_address,
        jurors.reputation_score,
        jurors.accuracy_rate
    FROM jurors
    WHERE 
        active = true
        AND banned = false
        AND available_for_cases = true
        AND current_active_cases < max_concurrent_cases
        AND jurors.reputation_score >= min_reputation
        AND contracts_completed >= min_completed
    ORDER BY 
        jurors.reputation_score DESC,
        accuracy_rate DESC NULLS LAST
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_company_trust_score IS 'Calculate trust score based on payment, appeals, and reviews';
COMMENT ON FUNCTION get_qualified_jurors IS 'Get list of qualified jurors for random selection';

-- ============================================
-- SAMPLE DATA / EXAMPLES
-- ============================================

COMMENT ON DATABASE postgres IS 'Appeal System Summary:
- appeals: Dispute cases with evidence and resolution
- appeal_evidence: Files, logs, and proof submitted by parties
- jurors: Qualified community members who vote on disputes
- jury_assignments: Jurors assigned to specific cases
- reputation_history: Complete audit trail of reputation changes
- company_trust_scores: Comprehensive metrics for companies
- ai_dispute_analysis: AI-powered case analysis before human review
';
