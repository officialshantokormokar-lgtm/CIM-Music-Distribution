-- CIM Music upgrade: run once in Supabase SQL Editor after the existing schema.
-- Release review metadata and admin-managed public links.
alter table public.releases add column if not exists admin_note text;
alter table public.releases add column if not exists upc text;
alter table public.payment_requests add column if not exists admin_note text;
alter table public.oac_requests add column if not exists admin_note text;

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  social_links jsonb not null default '{}'::jsonb,
  legal_links jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings" on public.site_settings for select using (true);
drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings" on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
insert into public.site_settings(id) values(1) on conflict(id) do nothing;

-- Artists can edit their own release content, but cannot change review decisions or admin metadata.
create or replace function public.protect_release_review_fields() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if old.artist_id <> auth.uid() then raise exception 'Not your release'; end if;
    new.status := old.status;
    new.admin_note := old.admin_note;
    new.upc := old.upc;
    new.artist_id := old.artist_id;
  end if;
  new.updated_at := now();
  return new;
end; $$;
drop trigger if exists protect_release_review_fields on public.releases;
create trigger protect_release_review_fields before update on public.releases
for each row execute function public.protect_release_review_fields();

drop policy if exists "release owner update or admin" on public.releases;
create policy "release owner update or admin" on public.releases for update to authenticated
using (artist_id=auth.uid() or public.is_admin())
with check (artist_id=auth.uid() or public.is_admin());

-- Notifications stored for dashboard display. Email delivery requires an SMTP/email provider configuration.
create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null, body text not null, href text,
 read_at timestamptz, created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications" on public.notifications for select to authenticated using(user_id=auth.uid() or public.is_admin());
drop policy if exists "Admins create notifications" on public.notifications;
create policy "Admins create notifications" on public.notifications for insert to authenticated with check(public.is_admin());
drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read" on public.notifications for update to authenticated using(user_id=auth.uid() or public.is_admin()) with check(user_id=auth.uid() or public.is_admin());
