-- CIM Music: full artist release editor + safe resubmission workflow.
-- Run once in Supabase SQL Editor.

create or replace function public.protect_release_review_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if old.artist_id <> auth.uid() then
      raise exception 'Not your release';
    end if;

    if old.status not in ('In Issue', 'Rejected', 'Error') then
      raise exception 'This release is locked. Only releases returned for correction can be edited.';
    end if;

    -- Artists may edit release metadata and files, but cannot change review/admin fields.
    new.artist_id := old.artist_id;
    new.upc := old.upc;
    new.admin_note := old.admin_note;
    new.status := 'Under Review';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_release_review_fields on public.releases;
create trigger protect_release_review_fields
before update on public.releases
for each row execute function public.protect_release_review_fields();

-- Remove older/overlapping release update policies so the intended rule is unambiguous.
drop policy if exists "release owner update or admin" on public.releases;
drop policy if exists "release owner update returned or admin" on public.releases;
create policy "release owner update returned or admin"
on public.releases
for update to authenticated
using ((artist_id = auth.uid() and status in ('In Issue', 'Rejected', 'Error')) or public.is_admin())
with check ((artist_id = auth.uid() and status = 'Under Review') or public.is_admin());
