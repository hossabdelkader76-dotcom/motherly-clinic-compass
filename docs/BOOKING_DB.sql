-- Patient self-booking support. Apply through Lovable (database SQL editor /
-- Lovable agent) so the schema change is recorded by the platform.
-- 1) A patient may create and update only her own patient record, so a new
--    sign-up can complete her profile accurately before booking.
create policy "patient ins own record" on public.patients
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "patient upd own record" on public.patients
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 2) A patient may book an appointment only for her own patient record.
create policy "patient ins own appts" on public.appointments
  for insert to authenticated
  with check (
    patient_id in (
      select id from public.patients where user_id = (select auth.uid())
    )
  );

-- 3) Availability without leaking other patients: expose only the busy
--    start times for a doctor in a window, never who booked them.
create or replace function public.get_doctor_busy_slots(
  _doctor_id uuid,
  _from timestamptz,
  _to timestamptz
)
returns table (starts_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select a.starts_at
  from public.appointments a
  where a.doctor_id = _doctor_id
    and a.starts_at >= _from
    and a.starts_at < _to
  order by a.starts_at
$$;

revoke execute on function public.get_doctor_busy_slots(uuid, timestamptz, timestamptz)
  from public, anon;
grant execute on function public.get_doctor_busy_slots(uuid, timestamptz, timestamptz)
  to authenticated;

-- 4) Prevent double-booking the same doctor at the same start time.
create unique index if not exists appointments_doctor_starts_at_key
  on public.appointments (doctor_id, starts_at);
