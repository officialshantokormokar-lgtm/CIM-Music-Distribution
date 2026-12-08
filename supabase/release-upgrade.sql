-- Run this once in Supabase SQL Editor to upgrade an existing CIM Music database.
-- Stores per-track metadata and audio storage paths for Single and EP releases.
alter table public.releases
  add column if not exists tracks jsonb not null default '[]'::jsonb;

-- The existing release-files bucket is private and has a 100 MB object limit.
-- Keep this policy in place for artist-owned release uploads.
