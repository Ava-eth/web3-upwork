-- Migration 008: NFT Badge Factory & On-Chain Quest NFT Claims

CREATE TABLE IF NOT EXISTS public.quest_nft_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id TEXT UNIQUE NOT NULL,
    collection_address TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    base_uri TEXT NOT NULL,
    tx_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quest_claimed_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id TEXT NOT NULL,
    participant_address TEXT NOT NULL,
    badge_address TEXT NOT NULL,
    token_id NUMERIC NOT NULL,
    token_uri TEXT NOT NULL,
    tx_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quest_nft_collections_campaign ON public.quest_nft_collections(campaign_id);
CREATE INDEX IF NOT EXISTS idx_quest_claimed_badges_participant ON public.quest_claimed_badges(participant_address);

DROP POLICY IF EXISTS "quest_nft_collections_read" ON public.quest_nft_collections;
DROP POLICY IF EXISTS "quest_nft_collections_write" ON public.quest_nft_collections;
CREATE POLICY "quest_nft_collections_read" ON public.quest_nft_collections FOR SELECT USING (true);
CREATE POLICY "quest_nft_collections_write" ON public.quest_nft_collections FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "quest_claimed_badges_read" ON public.quest_claimed_badges;
DROP POLICY IF EXISTS "quest_claimed_badges_write" ON public.quest_claimed_badges;
CREATE POLICY "quest_claimed_badges_read" ON public.quest_claimed_badges FOR SELECT USING (true);
CREATE POLICY "quest_claimed_badges_write" ON public.quest_claimed_badges FOR ALL USING (true) WITH CHECK (true);
