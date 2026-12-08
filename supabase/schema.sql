create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, company_name text, country text, phone text, artist_name text,
 date_of_birth date, profile_photo_url text, spotify_url text, apple_music_url text,
 role text not null default 'artist' check(role in ('artist','admin')),
 guideline_strikes int not null default 0, temporary_stop boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 plan_id text not null check(plan_id in ('free','basic','pro','commercial')),
 status text not null default 'pending', started_at timestamptz, expires_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.payment_requests (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 plan_id text not null, method text not null, transaction_id text not null,
 status text not null default 'pending' check(status in ('pending','received','rejected')),
 reviewed_by uuid references profiles(id), reviewed_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.releases (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 title text not null, kind text not null check(kind in ('single','ep')), version text,
 artist_names text[] not null default '{}', label_name text, main_genre text, sub_genre text,
 upc text, p_line text, c_line text, lyricist text, composer text, platforms text[] not null default '{}',
 audio_path text, artwork_path text,
 status text not null default 'In Progress' check(status in ('In Progress','Under Review','Approved','Rejected','In Issue','Distributed')),
 admin_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.oac_requests (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 artist_name text, artist_channel text, topic_channel text, country text, status text not null default 'pending',
 admin_note text, created_at timestamptz not null default now()
);
create table if not exists public.payout_profiles (
 artist_id uuid primary key references profiles(id) on delete cascade, legal_name text, phone text, email text,
 address text, method text, account_number text, updated_at timestamptz not null default now()
);
create table if not exists public.payout_requests (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 amount numeric(12,2) not null, month int, year int, status text not null default 'pending', created_at timestamptz not null default now()
);
create table if not exists public.royalty_earnings (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references profiles(id) on delete cascade,
 amount numeric(12,2) not null, currency text not null default 'BDT', month int not null, year int not null,
 source text, created_at timestamptz not null default now(), unique(artist_id,month,year,source)
);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name,company_name,country,phone)
values(new.id,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'company_name',new.raw_user_meta_data->>'country',new.raw_user_meta_data->>'phone'); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table profiles enable row level security;
alter table subscriptions enable row level security;
alter table payment_requests enable row level security;
alter table releases enable row level security;
alter table oac_requests enable row level security;
alter table payout_profiles enable row level security;
alter table payout_requests enable row level security;
alter table royalty_earnings enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
create policy "profile read own or admin" on profiles for select using(id=auth.uid() or is_admin());
create policy "profile insert own" on profiles for insert with check(id=auth.uid());
create policy "profile update own or admin" on profiles for update using(id=auth.uid() or is_admin()) with check(id=auth.uid() or is_admin());
create policy "subscriptions read own/admin" on subscriptions for select using(artist_id=auth.uid() or is_admin());
create policy "artist free subscription request" on subscriptions for insert with check(artist_id=auth.uid() and plan_id='free');
create policy "admin subscriptions manage" on subscriptions for all using(is_admin()) with check(is_admin());
create policy "payment own/admin read" on payment_requests for select using(artist_id=auth.uid() or is_admin());
create policy "payment own create" on payment_requests for insert with check(artist_id=auth.uid());
create policy "admin payment manage" on payment_requests for all using(is_admin()) with check(is_admin());
create policy "release own/admin read" on releases for select using(artist_id=auth.uid() or is_admin());
create policy "release own create" on releases for insert with check(artist_id=auth.uid() and not exists(select 1 from profiles where id=auth.uid() and temporary_stop));
create policy "release owner update or admin" on releases for update using(artist_id=auth.uid() or is_admin()) with check(artist_id=auth.uid() or is_admin());
create policy "admin release delete" on releases for delete using(is_admin());
create policy "oac own/admin" on oac_requests for select using(artist_id=auth.uid() or is_admin());
create policy "oac own create" on oac_requests for insert with check(artist_id=auth.uid());
create policy "oac admin update" on oac_requests for update using(is_admin()) with check(is_admin());
create policy "payout profile own/admin" on payout_profiles for all using(artist_id=auth.uid() or is_admin()) with check(artist_id=auth.uid() or is_admin());
create policy "payout request own/admin" on payout_requests for all using(artist_id=auth.uid() or is_admin()) with check(artist_id=auth.uid() or is_admin());
create policy "earnings own/admin read" on royalty_earnings for select using(artist_id=auth.uid() or is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('release-files','release-files',false,104857600,array['audio/mpeg','audio/wav','audio/flac','image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy "artist upload own release files" on storage.objects for insert to authenticated with check(bucket_id='release-files' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "artist read own release files or admin" on storage.objects for select to authenticated using(bucket_id='release-files' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));

-- Release track metadata (run as part of a fresh setup)
alter table public.releases add column if not exists tracks jsonb not null default '[]'::jsonb;
