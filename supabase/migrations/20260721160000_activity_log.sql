-- Create activity log table for tracking platform events
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_type VARCHAR(50) NOT NULL,
    -- 'job_posted', 'proposal_submitted', 'milestone_paid', 'user_verified', 'review_posted', etc.
    
    user_address VARCHAR(42) NOT NULL,
    related_job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    related_proposal_id UUID REFERENCES proposals(id) ON DELETE CASCADE,
    
    action_description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_log_type ON activity_log(activity_type);
CREATE INDEX IF NOT EXISTS idx_activity_log_user ON activity_log(user_address);
CREATE INDEX IF NOT EXISTS idx_activity_log_created ON activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_job ON activity_log(related_job_id);

-- Function to log activity
CREATE OR REPLACE FUNCTION log_activity(
    p_activity_type VARCHAR(50),
    p_user_address VARCHAR(42),
    p_action_description TEXT,
    p_related_job_id UUID DEFAULT NULL,
    p_related_proposal_id UUID DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
    v_activity_id UUID;
BEGIN
    INSERT INTO activity_log (
        activity_type,
        user_address,
        action_description,
        related_job_id,
        related_proposal_id,
        metadata
    ) VALUES (
        p_activity_type,
        p_user_address,
        p_action_description,
        p_related_job_id,
        p_related_proposal_id,
        p_metadata
    )
    RETURNING id INTO v_activity_id;
    
    RETURN v_activity_id;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically log activities

-- Log when a job is posted
CREATE OR REPLACE FUNCTION log_job_posted()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM log_activity(
        'job_posted',
        NEW.client_address,
        'Posted new job',
        NEW.id,
        NULL,
        jsonb_build_object('job_title', NEW.title, 'budget', NEW.budget_usdc)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_job_posted
    AFTER INSERT ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION log_job_posted();

-- Log when a proposal is submitted
CREATE OR REPLACE FUNCTION log_proposal_submitted()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM log_activity(
        'proposal_submitted',
        NEW.freelancer_address,
        'Submitted proposal',
        NEW.job_id,
        NEW.id,
        jsonb_build_object('bid_amount', NEW.bid_usdc)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_proposal_submitted
    AFTER INSERT ON proposals
    FOR EACH ROW
    EXECUTE FUNCTION log_proposal_submitted();

-- Log when a profile is created/updated with verification
CREATE OR REPLACE FUNCTION log_profile_verification()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if verification status changed to true
    IF (NEW.verified_developer = TRUE AND (OLD IS NULL OR OLD.verified_developer = FALSE)) OR
       (NEW.verified_identity = TRUE AND (OLD IS NULL OR OLD.verified_identity = FALSE)) THEN
        PERFORM log_activity(
            'user_verified',
            NEW.address,
            'Verified identity',
            NULL,
            NULL,
            jsonb_build_object('verification_type', 
                CASE 
                    WHEN NEW.verified_developer THEN 'developer'
                    WHEN NEW.verified_identity THEN 'identity'
                    ELSE 'unknown'
                END
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_profile_verification
    AFTER INSERT OR UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION log_profile_verification();

COMMENT ON TABLE activity_log IS 'Centralized activity log for platform events, used in admin dashboard and activity feeds';
COMMENT ON FUNCTION log_activity IS 'Helper function to create activity log entries programmatically';
