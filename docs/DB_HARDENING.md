# Database hardening proposal

`DB_HARDENING_PROPOSAL.sql` in this folder is a **proposal, not a migration**.
Per `AGENTS.md`, Lovable manages the database — do not hand-edit `drizzle/`
or `supabase/migrations/`. Give the SQL file to Lovable and ask it to create
a migration from it (or apply it in the Supabase SQL editor if you manage the
project outside Lovable).

## What it changes and why

1. **C4 — first-user-becomes-admin (privilege escalation).** The signup
   trigger makes the next signup admin whenever no admin row exists. That is
   not just a day-one bootstrap: if the admin's role is ever deleted, the
   next random signup takes over the clinic. The proposal makes every signup
   a patient (staff roles only via an admin calling `set_user_role`) and adds
   a guard so `set_user_role` cannot remove the last admin. **Precondition:**
   an admin must already exist — the file starts with a check query.
2. **M3 — doctors' phone numbers readable by any patient.** The `doctors`
   select policy is `using (true)` for all signed-in users and the row
   includes `phone`. The proposal adds a `doctors_public` view without
   `phone` for patient-facing screens and restricts the base table to staff.
   Frontend note: when data wiring lands, patient/booking queries must use
   `doctors_public`.
3. **M4 — double-booking.** Nothing stops two appointments for the same
   doctor at the same time. The proposal adds a unique index on
   `(doctor_id, starts_at)`, with an optional stronger exclusion constraint
   (needs an `ends_at` column) that also blocks overlapping appointments of
   different lengths. Check for existing duplicates first (query included).
4. **C3 helper — admin approval screen.** `requested_role` from signup is
   stored in auth metadata the client cannot read, so there is currently no
   way for an admin to see doctor/nurse requests. `admin_list_users()`
   exposes profiles + current role + requested role to admins only; the
   approval action itself already exists (`set_user_role`).
5. **Optional:** `bills.service_id` foreign key (keeping the price snapshot)
   and typed `doctor_schedules` weekday/time columns so bookings can be
   validated against working hours.

## Order

Run the pre-checks, then apply section 1 first (it is the security issue),
then 2–4 in any order. Section 5 whenever convenient.
