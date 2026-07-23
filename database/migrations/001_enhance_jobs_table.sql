-- Migration: Enhance Jobs Table for WorkChain v1.0
-- Date: 2026-01-21
-- Description: Add comprehensive fields for fixed price and hourly contracts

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

-- Create index on contract type for filtering
CREATE INDEX IF NOT EXISTS idx_jobs_contract_type ON jobs(contract_type);
CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_jobs_experience_level ON jobs(experience_level);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location);
CREATE INDEX IF NOT EXISTS idx_jobs_organization_id ON jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs(featured) WHERE featured = TRUE;

-- Add comment for documentation
COMMENT ON COLUMN jobs.contract_type IS 'Type of contract: fixed (total budget) or hourly (rate range)';
COMMENT ON COLUMN jobs.job_type IS 'Type of engagement: freelance, full-time, dao-contributor, etc.';
COMMENT ON COLUMN jobs.hourly_rate_min IS 'Minimum hourly rate for hourly contracts';
COMMENT ON COLUMN jobs.hourly_rate_max IS 'Maximum hourly rate for hourly contracts';
COMMENT ON COLUMN jobs.views IS 'Number of times job has been viewed';
