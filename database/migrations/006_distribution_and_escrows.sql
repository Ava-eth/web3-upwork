-- Migration 006: Distribution Contract (DC) Rewards & Work Escrow Factory Tracking

-- 1. ChainHub Participant Reward Claims (DC)
CREATE TABLE IF NOT EXISTS public.dc_campaign_rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id NUMERIC NOT NULL,
    participant_address TEXT NOT NULL,
    amount_cgt NUMERIC NOT NULL,
    claim_id TEXT UNIQUE NOT NULL,
    tx_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. On-Chain Per-Milestone CGT Escrows
CREATE TABLE IF NOT EXISTS public.milestone_escrows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    milestone_id TEXT UNIQUE NOT NULL,
    escrow_address TEXT NOT NULL,
    client_address TEXT NOT NULL,
    freelancer_address TEXT NOT NULL,
    amount_cgt NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'funded', -- funded, work_submitted, client_approved, released, appealed, refunded
    proof_hash TEXT,
    proof_text TEXT,
    cancel_reason TEXT,
    client_approved BOOLEAN NOT NULL DEFAULT false,
    freelancer_confirmed BOOLEAN NOT NULL DEFAULT false,
    submitted_at TIMESTAMPTZ,
    deadline_at TIMESTAMPTZ,
    tx_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Appeal Proof Submissions (3-Day Max Evidence Window)
CREATE TABLE IF NOT EXISTS public.appeal_proofs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    milestone_id TEXT NOT NULL REFERENCES public.milestone_escrows(milestone_id) ON DELETE CASCADE,
    submitter_address TEXT NOT NULL,
    submitter_role TEXT NOT NULL, -- client, freelancer
    proof_text TEXT NOT NULL,
    attachment_url TEXT,
    tx_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_dc_campaign_rewards_participant ON public.dc_campaign_rewards(participant_address);
CREATE INDEX IF NOT EXISTS idx_milestone_escrows_job_id ON public.milestone_escrows(job_id);
CREATE INDEX IF NOT EXISTS idx_milestone_escrows_status ON public.milestone_escrows(status);
CREATE INDEX IF NOT EXISTS idx_appeal_proofs_milestone_id ON public.appeal_proofs(milestone_id);
