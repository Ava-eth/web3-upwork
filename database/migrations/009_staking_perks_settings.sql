-- Migration 009: Staking Perks Thresholds Settings (Admin Customizable)

CREATE TABLE IF NOT EXISTS public.platform_staking_settings (
    key TEXT PRIMARY KEY,
    value NUMERIC NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed Default Customizable Staking Perks Thresholds
INSERT INTO public.platform_staking_settings (key, value, description) VALUES
('stake_apply_jobs_threshold', 50, 'Minimum WORK staked to unlock job application proposals'),
('stake_kyc_threshold', 100, 'Minimum WORK staked to unlock KYC identity verification access'),
('stake_pro_threshold', 500, 'Minimum WORK staked to unlock Pro/Premium membership perks'),
('stake_chainhub_threshold', 25, 'Minimum WORK staked to claim ChainHub quest rewards')
ON CONFLICT (key) DO NOTHING;

DROP POLICY IF EXISTS "platform_staking_settings_read" ON public.platform_staking_settings;
DROP POLICY IF EXISTS "platform_staking_settings_write" ON public.platform_staking_settings;
CREATE POLICY "platform_staking_settings_read" ON public.platform_staking_settings FOR SELECT USING (true);
CREATE POLICY "platform_staking_settings_write" ON public.platform_staking_settings FOR ALL USING (true) WITH CHECK (true);
