-- Enhanced Job Features Migration
-- Adds support for: interviews, milestones, time tracking, enhanced messaging, portfolios

-- =====================================================
-- 1. INTERVIEW & SELECTION SYSTEM
-- =====================================================

-- Interview requests from clients to shortlisted candidates
CREATE TABLE IF NOT EXISTS interview_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  proposal_id UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  freelancer_address TEXT NOT NULL,
  client_address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  meeting_url TEXT,
  notes TEXT,
  client_rating INTEGER CHECK (client_rating >= 1 AND client_rating <= 5),
  client_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Candidate ranking by client
CREATE TABLE IF NOT EXISTS proposal_rankings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  proposal_id UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  client_address TEXT NOT NULL,
  rank_score INTEGER NOT NULL DEFAULT 0,
  is_shortlisted BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, proposal_id)
);

-- =====================================================
-- 2. MILESTONE-BASED PAYMENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  amount_usdc DECIMAL(18, 6) NOT NULL,
  sequence_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'submitted', 'approved', 'paid', 'rejected')),
  due_date TIMESTAMPTZ,
  submission_notes TEXT,
  submission_url TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_milestones_job ON project_milestones(job_id);
CREATE INDEX idx_milestones_status ON project_milestones(status);

-- =====================================================
-- 3. TIME TRACKING FOR HOURLY CONTRACTS
-- =====================================================

CREATE TABLE IF NOT EXISTS time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  freelancer_address TEXT NOT NULL,
  date DATE NOT NULL,
  hours DECIMAL(5, 2) NOT NULL CHECK (hours > 0 AND hours <= 24),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'invoiced')),
  hourly_rate_usdc DECIMAL(18, 6),
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_time_entries_job ON time_entries(job_id);
CREATE INDEX idx_time_entries_freelancer ON time_entries(freelancer_address);
CREATE INDEX idx_time_entries_date ON time_entries(date);
CREATE INDEX idx_time_entries_status ON time_entries(status);

-- Time entry invoices
CREATE TABLE IF NOT EXISTS time_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  freelancer_address TEXT NOT NULL,
  client_address TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_hours DECIMAL(8, 2) NOT NULL,
  hourly_rate_usdc DECIMAL(18, 6) NOT NULL,
  total_amount_usdc DECIMAL(18, 6) NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'paid', 'disputed')),
  notes TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoices_job ON time_invoices(job_id);
CREATE INDEX idx_invoices_freelancer ON time_invoices(freelancer_address);
CREATE INDEX idx_invoices_status ON time_invoices(status);

-- Link time entries to invoices
CREATE TABLE IF NOT EXISTS invoice_time_entries (
  invoice_id UUID NOT NULL REFERENCES time_invoices(id) ON DELETE CASCADE,
  time_entry_id UUID NOT NULL REFERENCES time_entries(id) ON DELETE CASCADE,
  PRIMARY KEY (invoice_id, time_entry_id)
);

-- =====================================================
-- 4. ENHANCED MESSAGING WITH FILE ATTACHMENTS
-- =====================================================

-- File attachments for messages
CREATE TABLE IF NOT EXISTS message_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES job_messages(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size_bytes BIGINT,
  ipfs_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_attachments_message ON message_attachments(message_id);

-- Message reactions
CREATE TABLE IF NOT EXISTS message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES job_messages(id) ON DELETE CASCADE,
  user_address TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('👍', '👎', '❤️', '🎉', '🔥', '👀', '✅')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(message_id, user_address, reaction)
);

CREATE INDEX idx_reactions_message ON message_reactions(message_id);

-- Message read receipts
CREATE TABLE IF NOT EXISTS message_read_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES job_messages(id) ON DELETE CASCADE,
  user_address TEXT NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(message_id, user_address)
);

CREATE INDEX idx_read_receipts_message ON message_read_receipts(message_id);
CREATE INDEX idx_read_receipts_user ON message_read_receipts(user_address);

-- Typing indicators (ephemeral, can be cleaned up periodically)
CREATE TABLE IF NOT EXISTS typing_indicators (
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_address TEXT NOT NULL,
  last_typing_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (job_id, user_address)
);

-- =====================================================
-- 5. PORTFOLIO & WORK SAMPLES
-- =====================================================

CREATE TABLE IF NOT EXISTS proposal_portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  file_url TEXT,
  ipfs_hash TEXT,
  thumbnail_url TEXT,
  tags TEXT[],
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portfolios_proposal ON proposal_portfolios(proposal_id);

-- User's general portfolio (not proposal-specific)
CREATE TABLE IF NOT EXISTS user_portfolio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_address TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  file_url TEXT,
  ipfs_hash TEXT,
  thumbnail_url TEXT,
  tags TEXT[],
  display_order INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_portfolio_address ON user_portfolio_items(user_address);
CREATE INDEX idx_user_portfolio_featured ON user_portfolio_items(is_featured) WHERE is_featured = TRUE;

-- =====================================================
-- 6. NOTIFICATIONS SYSTEM
-- =====================================================

CREATE TABLE IF NOT EXISTS user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_address TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  metadata JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON user_notifications(user_address);
CREATE INDEX idx_notifications_unread ON user_notifications(user_address, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_created ON user_notifications(created_at DESC);

-- Email digest preferences
CREATE TABLE IF NOT EXISTS email_digest_settings (
  user_address TEXT PRIMARY KEY,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('realtime', 'daily', 'weekly', 'never')),
  include_messages BOOLEAN DEFAULT TRUE,
  include_proposals BOOLEAN DEFAULT TRUE,
  include_payments BOOLEAN DEFAULT TRUE,
  include_deadlines BOOLEAN DEFAULT TRUE,
  email_address TEXT,
  last_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 7. CALENDAR & DEADLINES
-- =====================================================

CREATE TABLE IF NOT EXISTS contract_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('deadline', 'meeting', 'milestone_due', 'review_due', 'payment_scheduled')),
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  location TEXT,
  meeting_url TEXT,
  reminder_sent BOOLEAN DEFAULT FALSE,
  created_by TEXT NOT NULL,
  participants TEXT[] NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contract_events_job ON contract_events(job_id);
CREATE INDEX idx_contract_events_time ON contract_events(start_time);
CREATE INDEX idx_contract_events_participants ON contract_events USING GIN(participants);

-- =====================================================
-- 8. EXTEND EXISTING TABLES
-- =====================================================

-- Add columns to jobs table for new features
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS has_milestones BOOLEAN DEFAULT FALSE;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS requires_interview BOOLEAN DEFAULT FALSE;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS max_interviews INTEGER DEFAULT 3;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS time_tracking_enabled BOOLEAN DEFAULT FALSE;

-- Add columns to proposals table
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS interview_status TEXT CHECK (interview_status IN ('none', 'requested', 'scheduled', 'completed'));
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS rank_score INTEGER DEFAULT 0;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS is_shortlisted BOOLEAN DEFAULT FALSE;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS portfolio_submitted BOOLEAN DEFAULT FALSE;

-- =====================================================
-- 9. FUNCTIONS & TRIGGERS
-- =====================================================

-- Update updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to new tables
CREATE TRIGGER update_interview_requests_updated_at BEFORE UPDATE ON interview_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_proposal_rankings_updated_at BEFORE UPDATE ON proposal_rankings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_project_milestones_updated_at BEFORE UPDATE ON project_milestones FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON time_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_invoices_updated_at BEFORE UPDATE ON time_invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_portfolio_items_updated_at BEFORE UPDATE ON user_portfolio_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_email_digest_settings_updated_at BEFORE UPDATE ON email_digest_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_contract_events_updated_at BEFORE UPDATE ON contract_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 10. VIEWS FOR COMMON QUERIES
-- =====================================================

-- View for proposal details with rankings and interviews
CREATE OR REPLACE VIEW proposal_details AS
SELECT 
  p.*,
  pr.rank_score,
  pr.is_shortlisted,
  pr.notes as ranking_notes,
  ir.status as interview_status,
  ir.scheduled_at as interview_scheduled_at,
  ir.client_rating as interview_rating,
  COUNT(pp.id) as portfolio_items_count
FROM proposals p
LEFT JOIN proposal_rankings pr ON p.id = pr.proposal_id
LEFT JOIN interview_requests ir ON p.id = ir.proposal_id
LEFT JOIN proposal_portfolios pp ON p.id = pp.proposal_id
GROUP BY p.id, pr.rank_score, pr.is_shortlisted, pr.notes, ir.status, ir.scheduled_at, ir.client_rating;

-- View for job milestones summary
CREATE OR REPLACE VIEW milestone_summary AS
SELECT 
  job_id,
  COUNT(*) as total_milestones,
  COUNT(*) FILTER (WHERE status = 'paid') as completed_milestones,
  SUM(amount_usdc) as total_amount,
  SUM(amount_usdc) FILTER (WHERE status = 'paid') as paid_amount,
  SUM(amount_usdc) FILTER (WHERE status IN ('pending', 'in_progress')) as remaining_amount
FROM project_milestones
GROUP BY job_id;

-- View for time tracking summary
CREATE OR REPLACE VIEW time_tracking_summary AS
SELECT 
  job_id,
  freelancer_address,
  COUNT(*) as total_entries,
  SUM(hours) as total_hours,
  SUM(hours) FILTER (WHERE status = 'approved') as approved_hours,
  SUM(hours) FILTER (WHERE status = 'pending') as pending_hours,
  SUM(hours * COALESCE(hourly_rate_usdc, 0)) FILTER (WHERE status = 'approved') as earned_amount
FROM time_entries
GROUP BY job_id, freelancer_address;

-- View for unread message counts
CREATE OR REPLACE VIEW unread_message_counts AS
SELECT 
  jm.job_id,
  COUNT(*) FILTER (WHERE mrr.id IS NULL AND jm.sender_address != u.address) as unread_count
FROM job_messages jm
CROSS JOIN (SELECT DISTINCT user_address as address FROM message_read_receipts UNION SELECT DISTINCT sender_address as address FROM job_messages) u
LEFT JOIN message_read_receipts mrr ON jm.id = mrr.message_id AND mrr.user_address = u.address
WHERE NOT jm.is_system
GROUP BY jm.job_id, u.address;

-- =====================================================
-- 11. RLS POLICIES (if using Row Level Security)
-- =====================================================

-- Enable RLS on new tables (commented out - enable if needed)
-- ALTER TABLE interview_requests ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE proposal_rankings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE project_milestones ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE time_invoices ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE message_attachments ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE message_read_receipts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE proposal_portfolios ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_portfolio_items ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE contract_events ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE interview_requests IS 'Interview scheduling and management for job candidates';
COMMENT ON TABLE proposal_rankings IS 'Client rankings and shortlisting of proposals';
COMMENT ON TABLE project_milestones IS 'Milestone-based payment tracking for large projects';
COMMENT ON TABLE time_entries IS 'Time tracking entries for hourly contracts';
COMMENT ON TABLE time_invoices IS 'Aggregated invoices from time entries';
COMMENT ON TABLE message_attachments IS 'File attachments for contract room messages';
COMMENT ON TABLE message_reactions IS 'Emoji reactions to messages';
COMMENT ON TABLE message_read_receipts IS 'Track which messages have been read by whom';
COMMENT ON TABLE typing_indicators IS 'Real-time typing status in contract room';
COMMENT ON TABLE proposal_portfolios IS 'Work samples attached to specific proposals';
COMMENT ON TABLE user_portfolio_items IS 'User''s general portfolio of work';
COMMENT ON TABLE user_notifications IS 'In-app notification system';
COMMENT ON TABLE email_digest_settings IS 'User preferences for email notifications';
COMMENT ON TABLE contract_events IS 'Calendar events and deadlines for contracts';
