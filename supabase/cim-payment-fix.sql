-- CIM Music payment workflow repair. Run in Supabase SQL Editor.
alter table public.payment_requests add column if not exists amount numeric(12,2);
alter table public.payment_requests add column if not exists currency text not null default 'BDT';
alter table public.payment_requests add column if not exists admin_note text;
alter table public.payment_requests add column if not exists reviewed_by uuid references public.profiles(id);
alter table public.payment_requests add column if not exists reviewed_at timestamptz;
alter table public.payment_requests add column if not exists created_at timestamptz not null default now();
create index if not exists payment_requests_status_created_idx on public.payment_requests(status,created_at desc);
create index if not exists payment_requests_artist_created_idx on public.payment_requests(artist_id,created_at desc);

create or replace function public.activate_paid_subscription() returns trigger
language plpgsql security definer set search_path=public as $$
begin
 if new.status='received' and old.status is distinct from 'received' then
  update public.subscriptions set status='expired' where artist_id=new.artist_id and status='active' and plan_id<>'free';
  insert into public.subscriptions(artist_id,plan_id,status,started_at,expires_at)
  values(new.artist_id,new.plan_id,'active',now(),now()+interval '30 days');
 end if;
 return new;
end; $$;
drop trigger if exists payment_activate_subscription on public.payment_requests;
create trigger payment_activate_subscription after update on public.payment_requests
for each row execute function public.activate_paid_subscription();

-- Artist can see own payment request and admin feedback; only admin can review it.
alter table public.payment_requests enable row level security;
drop policy if exists "payment own/admin read" on public.payment_requests;
create policy "payment own/admin read" on public.payment_requests for select using(artist_id=auth.uid() or public.is_admin());
drop policy if exists "payment own create" on public.payment_requests;
create policy "payment own create" on public.payment_requests for insert with check(artist_id=auth.uid() and status='pending');
drop policy if exists "admin payment manage" on public.payment_requests;
create policy "admin payment manage" on public.payment_requests for all using(public.is_admin()) with check(public.is_admin());

alter table public.releases add column if not exists artist_note text;
