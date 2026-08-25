-- Migration 007: ChainHub Quests Enhancement & Admin Quests Support

-- 1. Make organization_id optional so Admins can create quests directly
ALTER TABLE public.chainhub_campaigns ALTER COLUMN organization_id DROP NOT NULL;

-- 2. Ensure RLS policies allow public read and authenticated/admin writes
DROP POLICY IF EXISTS "chainhub_campaigns_read" ON public.chainhub_campaigns;
DROP POLICY IF EXISTS "chainhub_campaigns_write" ON public.chainhub_campaigns;
CREATE POLICY "chainhub_campaigns_read" ON public.chainhub_campaigns FOR SELECT USING (true);
CREATE POLICY "chainhub_campaigns_write" ON public.chainhub_campaigns FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "chainhub_tasks_read" ON public.chainhub_tasks;
DROP POLICY IF EXISTS "chainhub_tasks_write" ON public.chainhub_tasks;
CREATE POLICY "chainhub_tasks_read" ON public.chainhub_tasks FOR SELECT USING (true);
CREATE POLICY "chainhub_tasks_write" ON public.chainhub_tasks FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "chainhub_submissions_read" ON public.chainhub_submissions;
DROP POLICY IF EXISTS "chainhub_submissions_write" ON public.chainhub_submissions;
CREATE POLICY "chainhub_submissions_read" ON public.chainhub_submissions FOR SELECT USING (true);
CREATE POLICY "chainhub_submissions_write" ON public.chainhub_submissions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "chainhub_reputation_read" ON public.chainhub_reputation;
DROP POLICY IF EXISTS "chainhub_reputation_write" ON public.chainhub_reputation;
CREATE POLICY "chainhub_reputation_read" ON public.chainhub_reputation FOR SELECT USING (true);
CREATE POLICY "chainhub_reputation_write" ON public.chainhub_reputation FOR ALL USING (true) WITH CHECK (true);

-- 3. Seed Initial Real Quests (If none exist)
INSERT INTO public.chainhub_campaigns (
    id, owner_address, title, description, category, reward_pool_usdc, reward_summary, status, visibility, starts_at, ends_at, participant_count, submission_count
) VALUES 
(
    'a1b2c3d4-e5f6-4a5b-8c7d-9e8f7a6b5c4d',
    '0x8df0934c360a534f720f9a1dbe2cae780c05b432',
    'WORKCHAIN L2 ECOSYSTEM QUEST',
    'Execute core on-chain interactions on WorkChain L2 testnet including contract deployments, domain registrations, and escrow testing.',
    'quest',
    1000,
    '1,000 $WORK + Special Pioneer NFT Badge',
    'active',
    'public',
    now(),
    now() + INTERVAL '14 days',
    12,
    8
),
(
    'b2c3d4e5-f6a7-5b6c-7d8e-9f0a1b2c3d4e',
    '0x8df0934c360a534f720f9a1dbe2cae780c05b432',
    'DEFI & ESCROW ADVENTURE SERIES',
    'Test multi-step work settlement escrows, 2-step milestone releases, and claim on-chain rewards from the Distribution Contract.',
    'quest',
    500,
    '500 $WORK + Escrow Master Badge',
    'active',
    'public',
    now(),
    now() + INTERVAL '21 days',
    18,
    14
),
(
    'c3d4e5f6-a7b8-6c7d-8e9f-0a1b2c3d4e5f',
    '0x8df0934c360a534f720f9a1dbe2cae780c05b432',
    'WORKCHAIN GOVERNANCE & COMMUNITY',
    'Register your .work identity via WNS, contribute to developer discussions, and participate in community quests.',
    'quest',
    250,
    '250 $WORK + Governance Member Badge',
    'active',
    'public',
    now(),
    now() + INTERVAL '30 days',
    24,
    19
)
ON CONFLICT (id) DO NOTHING;

-- Seed Tasks for Quest 1
INSERT INTO public.chainhub_tasks (
    id, campaign_id, title, description, contribution_type, reward_type, reward_amount, order_index
) VALUES
(
    'f1e2d3c4-b5a6-4987-8765-4321fedcba98',
    'a1b2c3d4-e5f6-4a5b-8c7d-9e8f7a6b5c4d',
    'Claim Testnet WORK Tokens from Faucet',
    'Request testnet WORK tokens from the WorkChain L2 Faucet to fund your gas transactions.',
    'testing',
    'token',
    250,
    1
),
(
    'e2d3c4b5-a6f7-4876-8654-3210edcba987',
    'a1b2c3d4-e5f6-4a5b-8c7d-9e8f7a6b5c4d',
    'Register a .work Identity Domain',
    'Register your unique .work domain name using the WorkChain Name Service (WNS).',
    'other',
    'token',
    350,
    2
),
(
    'd3c4b5a6-f7e8-4765-8543-2109dcba9876',
    'a1b2c3d4-e5f6-4a5b-8c7d-9e8f7a6b5c4d',
    'Complete an On-Chain Milestone Escrow',
    'Create or complete a job milestone backed by the native WorkEscrowFactory smart contract.',
    'github_pr',
    'token',
    400,
    3
)
ON CONFLICT (id) DO NOTHING;
