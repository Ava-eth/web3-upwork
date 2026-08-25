-- Add wns_domain column to profiles table for storing registered WNS (.work) domains
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wns_domain TEXT;
