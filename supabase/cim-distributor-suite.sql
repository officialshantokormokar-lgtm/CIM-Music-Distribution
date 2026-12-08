-- CIM distributor-suite extension. Run after cim-feature-upgrade.sql.
create extension if not exists pgcrypto;
alter table public.payment_requests add column if not exists amount numeric(12,2);
alter table public.payment_requests add column if not exists currency text not null default 'BDT';
alter table public.payment_requests add column if not exists artist_note text;
alter table public.payment_requests add column if not exists admin_note text;
create unique index if not exists payment_requests_method_trx_unique on public.payment_requests(method,lower(transaction_id));
alter table public.releases add column if not exists release_date date;
alter table public.releases add column if not exists scheduled_release_date date;
alter table public.releases add column if not exists language text;
alter table public.releases add column if not exists copyright_owner text;
alter table public.releases add column if not exists copyright_year int;
alter table public.releases add column if not exists primary_artist text;
alter table public.releases add column if not exists explicit_content boolean not null default false;
alter table public.releases add column if not exists metadata_status text not null default 'draft';

create table if not exists public.delivery_records(
 id uuid primary key default gen_random_uuid(), release_id uuid not null references public.releases(id) on delete cascade,
 artist_id uuid not null references public.profiles(id) on delete cascade, platform text not null,
 status text not null default 'queued' check(status in ('queued','processing','delivered','live','failed','taken_down')),
 platform_release_id text, delivered_at timestamptz, live_at timestamptz, admin_note text, created_at timestamptz not null default now()
);
alter table public.delivery_records add column if not exists store_url text;
create unique index if not exists delivery_records_release_platform_unique on public.delivery_records(release_id,platform);
alter table public.delivery_records enable row level security;
drop policy if exists "delivery read owner admin" on public.delivery_records;
create policy "delivery read owner admin" on public.delivery_records for select using(artist_id=auth.uid() or public.is_admin());
drop policy if exists "delivery admin manage" on public.delivery_records;
create policy "delivery admin manage" on public.delivery_records for all using(public.is_admin()) with check(public.is_admin());

create table if not exists public.royalty_statements(
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.profiles(id) on delete cascade,
 period_start date not null, period_end date not null, platform text not null, territory text, track_title text, isrc text,
 units bigint not null default 0, gross_amount numeric(14,4) not null default 0, net_amount numeric(14,4) not null default 0,
 currency text not null default 'USD', created_at timestamptz not null default now(), check(period_end>=period_start)
);
alter table public.royalty_statements enable row level security;
drop policy if exists "royalty statements own admin read" on public.royalty_statements;
create policy "royalty statements own admin read" on public.royalty_statements for select using(artist_id=auth.uid() or public.is_admin());
drop policy if exists "royalty statements admin manage" on public.royalty_statements;
create policy "royalty statements admin manage" on public.royalty_statements for all using(public.is_admin()) with check(public.is_admin());

create table if not exists public.support_tickets(
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.profiles(id) on delete cascade,
 subject text not null, category text not null default 'general', priority text not null default 'normal',
 status text not null default 'open' check(status in ('open','in_progress','waiting_artist','resolved','closed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.support_messages(
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null references public.support_tickets(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade, message text not null,
 is_internal boolean not null default false, created_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
drop policy if exists "ticket owner admin read" on public.support_tickets;
create policy "ticket owner admin read" on public.support_tickets for select using(artist_id=auth.uid() or public.is_admin());
drop policy if exists "ticket owner create" on public.support_tickets;
create policy "ticket owner create" on public.support_tickets for insert with check(artist_id=auth.uid());
drop policy if exists "ticket admin update" on public.support_tickets;
create policy "ticket admin update" on public.support_tickets for update using(public.is_admin()) with check(public.is_admin());
drop policy if exists "ticket messages visible" on public.support_messages;
create policy "ticket messages visible" on public.support_messages for select using(public.is_admin() or (not is_internal and exists(select 1 from public.support_tickets t where t.id=ticket_id and t.artist_id=auth.uid())));
drop policy if exists "ticket messages insert" on public.support_messages;
create policy "ticket messages insert" on public.support_messages for insert with check(sender_id=auth.uid() and (public.is_admin() or (not is_internal and exists(select 1 from public.support_tickets t where t.id=ticket_id and t.artist_id=auth.uid()))));

create table if not exists public.takedown_requests(
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.profiles(id) on delete cascade,
 release_id uuid references public.releases(id) on delete set null, platform text, reason text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','completed')),
 admin_note text, created_at timestamptz not null default now(), reviewed_at timestamptz
);
alter table public.takedown_requests enable row level security;
drop policy if exists "takedown owner admin read" on public.takedown_requests;
create policy "takedown owner admin read" on public.takedown_requests for select using(artist_id=auth.uid() or public.is_admin());
drop policy if exists "takedown owner create" on public.takedown_requests;
create policy "takedown owner create" on public.takedown_requests for insert with check(artist_id=auth.uid());
drop policy if exists "takedown admin manage" on public.takedown_requests;
create policy "takedown admin manage" on public.takedown_requests for all using(public.is_admin()) with check(public.is_admin());

create table if not exists public.artist_splits(
 id uuid primary key default gen_random_uuid(), release_id uuid not null references public.releases(id) on delete cascade,
 owner_artist_id uuid not null references public.profiles(id) on delete cascade, collaborator_name text not null,
 collaborator_email text, role text not null default 'performer', percentage numeric(5,2) not null check(percentage>0 and percentage<=100),
 status text not null default 'pending' check(status in ('pending','accepted','declined')), created_at timestamptz not null default now()
);
alter table public.artist_splits enable row level security;
drop policy if exists "splits owner admin read" on public.artist_splits;
create policy "splits owner admin read" on public.artist_splits for select using(owner_artist_id=auth.uid() or public.is_admin());
drop policy if exists "splits owner create" on public.artist_splits;
create policy "splits owner create" on public.artist_splits for insert with check(owner_artist_id=auth.uid());
drop policy if exists "splits owner update pending" on public.artist_splits;
create policy "splits owner update pending" on public.artist_splits for update using((owner_artist_id=auth.uid() and status='pending') or public.is_admin()) with check(owner_artist_id=auth.uid() or public.is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-photos','profile-photos',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
drop policy if exists "artist upload own profile photo" on storage.objects;
create policy "artist upload own profile photo" on storage.objects for insert to authenticated with check(bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "artist update own profile photo" on storage.objects;
create policy "artist update own profile photo" on storage.objects for update to authenticated using(bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "public read profile photos" on storage.objects;
create policy "public read profile photos" on storage.objects for select to public using(bucket_id='profile-photos');

create or replace function public.activate_paid_subscription() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status='received' and old.status is distinct from 'received' then
  update public.subscriptions set status='expired' where artist_id=new.artist_id and status='active' and plan_id<>'free';
  insert into public.subscriptions(artist_id,plan_id,status,started_at,expires_at)
  values(new.artist_id,new.plan_id,'active',now(),now()+interval '30 days');
 end if;
 return new;
end; $$;
