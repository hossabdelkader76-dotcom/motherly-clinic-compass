-- ============================================================================
-- DB HARDENING PROPOSAL — motherly-clinic-compass
-- ============================================================================
-- DO NOT apply by hand-editing drizzle/ or supabase/migrations/ (AGENTS.md:
-- Lovable manages the database). Give this file to Lovable and ask it to
-- create a migration with these changes, or paste it into the Supabase SQL
-- editor if you manage the project outside Lovable.
--
-- Covers code-review findings C4, M3, M4, plus a helper for C3.
-- Each section is independent; apply in order, C4 first.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 0. Pre-checks (run first, read the results before applying anything)
-- ----------------------------------------------------------------------------
-- An admin must already exist before section 1 removes auto-admin:
--   select count(*) from public.user_roles where role = 'admin';  -- must be >= 1
-- Existing double-bookings would block the unique index in section 3:
--   select doctor_id, starts_at, count(*) from public.appointments
--   where doctor_id is not null group by 1, 2 having count(*) > 1;


-- ----------------------------------------------------------------------------
-- 1. C4 — Remove "first user becomes admin" from the signup trigger
-- ----------------------------------------------------------------------------
-- Today: if no admin row exists, the next signup becomes admin. That fires
-- again if the admin's role is ever removed — the next random signup would
-- take over the clinic. After this change every signup is a patient; staff
-- roles are granted only by an existing admin via set_user_role.
-- PRECONDITION: at least one admin already exists (pre-check above). If the
-- clinic ever loses its only admin, restore one manually in the Supabase
-- dashboard / SQL editor instead of relying on signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, n, new.raw_user_meta_data->>'phone');
  -- requested_role in signup metadata is deliberately NOT trusted here:
  -- a doctor/nurse request stays a patient until an admin approves it.
  insert into public.user_roles (user_id, role) values (new.id, 'patient');
  insert into public.patients (user_id, name, phone)
  values (new.id, n, new.raw_user_meta_data->>'phone');
  return new;
end $$;

-- 1b. Guard set_user_role against removing the last admin (the other half of
-- C4: an admin demoting themselves used to re-arm the auto-admin trigger).
create or replace function public.set_user_role(_user_id uuid, _role app_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n text;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'not allowed';
  end if;
  if _role <> 'admin'
     and public.has_role(_user_id, 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'cannot remove the last admin';
  end if;
  select full_name into n from public.profiles where id = _user_id;
  delete from public.user_roles where user_id = _user_id;
  insert into public.user_roles (user_id, role) values (_user_id, _role);
  if _role = 'doctor' and not exists (select 1 from public.doctors where user_id = _user_id) then
    insert into public.doctors (user_id, name) values (_user_id, coalesce(n, ''));
  end if;
  if _role = 'nurse' and not exists (select 1 from public.nurses where user_id = _user_id) then
    insert into public.nurses (user_id, name) values (_user_id, coalesce(n, ''));
  end if;
  if _role = 'patient' and not exists (select 1 from public.patients where user_id = _user_id) then
    insert into public.patients (user_id, name) values (_user_id, coalesce(n, ''));
  end if;
end $$;
revoke execute on function public.set_user_role(uuid, app_role) from public, anon;
grant execute on function public.set_user_role(uuid, app_role) to authenticated;


-- ----------------------------------------------------------------------------
-- 2. M3 — Stop exposing doctors' phone numbers to every signed-in patient
-- ----------------------------------------------------------------------------
-- Today "read doctors" is using (true) for authenticated, and doctors.phone
-- is in the row, so any self-registered patient can read every doctor's
-- personal phone. Fix: a public view without phone for patient-facing
-- queries, and the base table readable by staff only.
-- NOTE for the frontend (data-wiring batch): patient/booking screens must
-- query doctors_public, not doctors. Admin/staff screens keep using doctors.
create or replace view public.doctors_public as
  select id, name, specialty, years, cases, deliveries, surgeries
  from public.doctors;
-- The view runs with its owner's rights (default), so it can read doctors
-- even though patients no longer can; it simply never selects phone.
grant select on public.doctors_public to authenticated;
-- If the library/booking pages should work signed-out later, also:
-- grant select on public.doctors_public to anon;

drop policy "read doctors" on public.doctors;
create policy "staff read doctors" on public.doctors
  for select to authenticated
  using ((select public.is_staff((select auth.uid()))));


-- ----------------------------------------------------------------------------
-- 3. M4 — Prevent double-booking a doctor
-- ----------------------------------------------------------------------------
-- Minimum viable fix: one appointment per doctor per start time.
-- (Resolve any duplicates from the pre-check first.)
create unique index if not exists appointments_doctor_starts_at_key
  on public.appointments (doctor_id, starts_at)
  where doctor_id is not null;

-- Stronger version (optional, needs an ends_at column + btree_gist):
-- prevents overlapping appointments of different lengths, not just equal
-- start times.
--   create extension if not exists btree_gist;
--   alter table public.appointments add column if not exists ends_at timestamptz;
--   update public.appointments set ends_at = starts_at + interval '30 minutes'
--     where ends_at is null;
--   alter table public.appointments alter column ends_at set not null;
--   alter table public.appointments add constraint appointments_no_overlap
--     exclude using gist (
--       doctor_id with =,
--       tstzrange(starts_at, ends_at) with &&
--     ) where (doctor_id is not null);
-- If you add the exclusion constraint, the unique index above is redundant.


-- ----------------------------------------------------------------------------
-- 4. C3 helper — Let an admin see signup role requests (approval screen)
-- ----------------------------------------------------------------------------
-- requested_role lives in auth.users metadata, which the client cannot read.
-- This security-definer function exposes it to admins only, so the admin
-- users screen can list accounts and approve doctor/nurse requests by
-- calling the existing set_user_role RPC.
create or replace function public.admin_list_users()
returns table (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  current_role app_role,
  requested_role text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'not allowed';
  end if;
  return query
    select
      p.id,
      p.full_name,
      u.email::text,
      p.phone,
      (select ur.role from public.user_roles ur where ur.user_id = p.id limit 1),
      u.raw_user_meta_data->>'requested_role',
      p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at;
end $$;
revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;


-- ----------------------------------------------------------------------------
-- 5. Optional, lower priority (from the review's minor list)
-- ----------------------------------------------------------------------------
-- Link bills to the price list while keeping the price snapshot:
--   alter table public.bills
--     add column if not exists service_id uuid references public.services(id) on delete set null;
--
-- doctor_schedules stores day/start/end as free text, so bookings cannot be
-- validated against working hours. Add typed columns and backfill by hand
-- (existing values are Arabic day names / text times), then drop the text
-- columns once the frontend uses the new ones:
--   alter table public.doctor_schedules
--     add column if not exists weekday int check (weekday between 0 and 6),
--     add column if not exists start_at time,
--     add column if not exists end_at time;
