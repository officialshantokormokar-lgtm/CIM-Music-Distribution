-- CIM Music Distribution feature upgrade. Run in Supabase SQL Editor.
alter table public.profiles add column if not exists email text;
update public.profiles p set email=u.email from auth.users u where u.id=p.id and p.email is null;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name,company_name,country,phone,email) values(new.id,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'company_name',new.raw_user_meta_data->>'country',new.raw_user_meta_data->>'phone',new.email) on conflict(id) do update set email=excluded.email; return new; end; $$;
alter table public.releases drop constraint if exists releases_status_check;
alter table public.releases add constraint releases_status_check check(status in ('In Progress','Under Review','Approved','Rejected','In Issue','Error','Distributed'));
create index if not exists subscriptions_artist_expiry_idx on public.subscriptions(artist_id,status,expires_at desc);
create index if not exists profiles_role_created_idx on public.profiles(role,created_at desc);
-- Paid subscription expiry is exactly 30 days from admin approval.
create or replace function public.activate_paid_subscription() returns trigger language plpgsql security definer set search_path=public as $$
begin if new.status='received' and old.status is distinct from 'received' then update public.subscriptions set status='expired' where artist_id=new.artist_id and status='active'; insert into public.subscriptions(artist_id,plan_id,status,started_at,expires_at) values(new.artist_id,new.plan_id,'active',now(),now()+interval '30 days'); end if; return new; end; $$;
drop trigger if exists payment_activate_subscription on public.payment_requests;
create trigger payment_activate_subscription after update on public.payment_requests for each row execute function public.activate_paid_subscription();
-- Artist updates to releases must be restricted by RLS policy below; review/admin columns remain admin-controlled in application logic.
drop policy if exists "release owner update or admin" on public.releases;
create policy "release owner update returned or admin" on public.releases for update using((artist_id=auth.uid() and status in ('In Issue','Rejected','Error')) or public.is_admin()) with check((artist_id=auth.uid() and status='Under Review') or public.is_admin());

-- Prevent an artist from changing their own role.
create or replace function public.guard_profile_privileges() returns trigger language plpgsql security definer set search_path=public as $$
begin if auth.uid() is not null and not public.is_admin() then new.role:=old.role; new.guideline_strikes:=old.guideline_strikes; new.temporary_stop:=old.temporary_stop; end if; return new; end; $$;
drop trigger if exists guard_profile_privileges_trigger on public.profiles;
create trigger guard_profile_privileges_trigger before update on public.profiles for each row execute function public.guard_profile_privileges();
