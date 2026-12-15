create type public.app_role as enum ('admin','doctor','nurse','patient');

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null default '', phone text, created_at timestamptz not null default now());
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
grant select, update on public.profiles to authenticated; grant all on public.profiles to service_role;
alter table public.user_roles enable row level security;
alter table public.profiles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
create or replace function public.is_staff(_user_id uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','doctor','nurse')) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.is_staff(uuid) to authenticated, service_role;

create policy "read roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "read profiles" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table public.doctors (id uuid primary key default gen_random_uuid(), user_id uuid unique, name text not null, specialty text not null default 'نساء وتوليد', phone text, years int not null default 0, cases int not null default 0, deliveries int not null default 0, surgeries int not null default 0, created_at timestamptz not null default now());
create table public.doctor_schedules (id uuid primary key default gen_random_uuid(), doctor_id uuid not null references public.doctors(id) on delete cascade, day text not null, start_time text not null, end_time text not null);
create index on public.doctor_schedules(doctor_id);
create table public.nurses (id uuid primary key default gen_random_uuid(), user_id uuid unique, name text not null, shift text not null default '', ward text not null default '', created_at timestamptz not null default now());
create table public.services (id uuid primary key default gen_random_uuid(), name text not null, price numeric not null default 0);
create table public.patients (id uuid primary key default gen_random_uuid(), user_id uuid unique, name text not null, age int, phone text, blood_type text, status text not null default 'متابعة حمل', pregnancy_week int, doctor_id uuid references public.doctors(id) on delete set null, room text, allergies text not null default 'لا يوجد', history text not null default '', last_visit date, next_visit date, bp text, pulse int, temp numeric, weight numeric, created_at timestamptz not null default now());
create index on public.patients(doctor_id);
create table public.bills (id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.patients(id) on delete cascade, service text not null, price numeric not null default 0, paid boolean not null default false, created_at timestamptz not null default now());
create index on public.bills(patient_id);
create table public.appointments (id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.patients(id) on delete cascade, doctor_id uuid references public.doctors(id) on delete set null, starts_at timestamptz not null, type text not null default 'كشف', created_at timestamptz not null default now());
create index on public.appointments(patient_id); create index on public.appointments(doctor_id, starts_at);
create table public.nurse_tasks (id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.patients(id) on delete cascade, due_at timestamptz not null default now(), task text not null, done boolean not null default false, created_at timestamptz not null default now());
create index on public.nurse_tasks(patient_id);

grant select, insert, update, delete on public.doctors, public.doctor_schedules, public.nurses, public.services, public.patients, public.bills, public.appointments, public.nurse_tasks to authenticated;
grant all on public.doctors, public.doctor_schedules, public.nurses, public.services, public.patients, public.bills, public.appointments, public.nurse_tasks to service_role;
alter table public.doctors enable row level security; alter table public.doctor_schedules enable row level security; alter table public.nurses enable row level security; alter table public.services enable row level security; alter table public.patients enable row level security; alter table public.bills enable row level security; alter table public.appointments enable row level security; alter table public.nurse_tasks enable row level security;

-- public-ish reference data for signed-in users; admin writes
create policy "read doctors" on public.doctors for select to authenticated using (true);
create policy "admin ins doctors" on public.doctors for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "admin upd doctors" on public.doctors for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "admin del doctors" on public.doctors for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "read schedules" on public.doctor_schedules for select to authenticated using (true);
create policy "admin ins schedules" on public.doctor_schedules for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "admin upd schedules" on public.doctor_schedules for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "admin del schedules" on public.doctor_schedules for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "read services" on public.services for select to authenticated using (true);
create policy "admin ins services" on public.services for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "admin upd services" on public.services for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "admin del services" on public.services for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "staff read nurses" on public.nurses for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "admin ins nurses" on public.nurses for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "admin upd nurses" on public.nurses for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "admin del nurses" on public.nurses for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));

-- patient data: staff full read/update; admin insert/delete; patient reads own
create policy "read patients" on public.patients for select to authenticated using ((select public.is_staff((select auth.uid()))) or user_id = (select auth.uid()));
create policy "staff ins patients" on public.patients for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "staff upd patients" on public.patients for update to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "admin del patients" on public.patients for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "read bills" on public.bills for select to authenticated using ((select public.is_staff((select auth.uid()))) or patient_id in (select id from public.patients where user_id = (select auth.uid())));
create policy "staff ins bills" on public.bills for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "staff upd bills" on public.bills for update to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "admin del bills" on public.bills for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "read appts" on public.appointments for select to authenticated using ((select public.is_staff((select auth.uid()))) or patient_id in (select id from public.patients where user_id = (select auth.uid())));
create policy "staff ins appts" on public.appointments for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "staff upd appts" on public.appointments for update to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "staff del appts" on public.appointments for delete to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "staff read tasks" on public.nurse_tasks for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "staff ins tasks" on public.nurse_tasks for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "staff upd tasks" on public.nurse_tasks for update to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "staff del tasks" on public.nurse_tasks for delete to authenticated using ((select public.is_staff((select auth.uid()))));

-- signup: profile + role (first user admin, others patient) + patient file
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare n text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1));
begin
  insert into public.profiles(id, full_name, phone) values (new.id, n, new.raw_user_meta_data->>'phone');
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles(user_id, role) values (new.id, 'patient');
    insert into public.patients(user_id, name, phone) values (new.id, n, new.raw_user_meta_data->>'phone');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- admin changes a user's role and links staff records
create or replace function public.set_user_role(_user_id uuid, _role app_role) returns void language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'not allowed'; end if;
  select full_name into n from public.profiles where id = _user_id;
  delete from public.user_roles where user_id = _user_id;
  insert into public.user_roles(user_id, role) values (_user_id, _role);
  if _role = 'doctor' and not exists (select 1 from public.doctors where user_id = _user_id) then insert into public.doctors(user_id, name) values (_user_id, coalesce(n,'')); end if;
  if _role = 'nurse' and not exists (select 1 from public.nurses where user_id = _user_id) then insert into public.nurses(user_id, name) values (_user_id, coalesce(n,'')); end if;
  if _role = 'patient' and not exists (select 1 from public.patients where user_id = _user_id) then insert into public.patients(user_id, name) values (_user_id, coalesce(n,'')); end if;
end $$;
revoke execute on function public.set_user_role(uuid, app_role) from public, anon;
grant execute on function public.set_user_role(uuid, app_role) to authenticated;

insert into public.services(name, price) values ('كشف عادي',400),('كشف استشاري',700),('سونار 2D',350),('سونار 4D',900),('ولادة طبيعية',8000),('ولادة قيصرية',15000),('منظار رحمي',12000),('تحاليل متابعة حمل',600),('إقامة يوم بالقسم',1500),('حضانة يوم',2500);
insert into public.doctors(id, name, specialty, phone, years, cases, deliveries, surgeries) values
('00000000-0000-0000-0000-0000000000d1','د. منى عبد الرحمن','استشاري نساء وتوليد','01001234567',18,1240,860,310),
('00000000-0000-0000-0000-0000000000d2','د. أحمد السيد','أخصائي حقن مجهري وعقم','01112345678',11,780,320,190),
('00000000-0000-0000-0000-0000000000d3','د. سارة فؤاد','أخصائي حمل حرج','01223456789',8,540,410,95);
insert into public.doctor_schedules(doctor_id, day, start_time, end_time) values
('00000000-0000-0000-0000-0000000000d1','السبت','10:00','16:00'),('00000000-0000-0000-0000-0000000000d1','الاثنين','10:00','16:00'),('00000000-0000-0000-0000-0000000000d1','الأربعاء','12:00','18:00'),
('00000000-0000-0000-0000-0000000000d2','الأحد','14:00','20:00'),('00000000-0000-0000-0000-0000000000d2','الثلاثاء','14:00','20:00'),
('00000000-0000-0000-0000-0000000000d3','السبت','16:00','22:00'),('00000000-0000-0000-0000-0000000000d3','الخميس','09:00','15:00');
insert into public.nurses(name, shift, ward) values ('هالة محمود','صباحي 8ص - 4م','غرفة الولادة'),('إيمان سعيد','مسائي 4م - 12ص','الإقامة'),('نورا خالد','ليلي 12ص - 8ص','الحضانات');
insert into public.patients(id, name, age, phone, blood_type, status, pregnancy_week, doctor_id, room, allergies, history, last_visit, next_visit, bp, pulse, temp, weight) values
('00000000-0000-0000-0000-0000000000a1','ياسمين حسن',28,'01098765432','O+','متابعة حمل',32,'00000000-0000-0000-0000-0000000000d1',null,'لا يوجد','حمل أول، سكر حمل مُتحكم فيه','2026-12-08','2026-12-22','120/80',82,36.8,74),
('00000000-0000-0000-0000-0000000000a2','رحاب علي',33,'01187654321','A-','ولادة',39,'00000000-0000-0000-0000-0000000000d3','غرفة 3','بنسلين','قيصرية سابقة 2022','2026-12-15','2026-12-16','135/88',96,37.1,81),
('00000000-0000-0000-0000-0000000000a3','دعاء إبراهيم',30,'01276543210','B+','بعد الولادة',null,'00000000-0000-0000-0000-0000000000d1','غرفة 7','لا يوجد','ولادة طبيعية منذ يومين','2026-12-14','2026-12-21','118/76',78,36.9,68);
insert into public.bills(patient_id, service, price, paid) values
('00000000-0000-0000-0000-0000000000a1','كشف استشاري',700,true),('00000000-0000-0000-0000-0000000000a1','سونار 4D',900,false),
('00000000-0000-0000-0000-0000000000a2','ولادة قيصرية',15000,false),('00000000-0000-0000-0000-0000000000a3','ولادة طبيعية',8000,true);
insert into public.appointments(patient_id, doctor_id, starts_at, type) values
('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000d1','2026-12-22 10:00+02','متابعة حمل'),
('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000d3','2026-12-16 16:00+02','عملية قيصرية'),
('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000d1','2026-12-21 13:00+02','مراجعة بعد الولادة');
insert into public.nurse_tasks(patient_id, due_at, task) values
('00000000-0000-0000-0000-0000000000a2','2026-12-15 09:00+02','قياس الضغط والنبض'),
('00000000-0000-0000-0000-0000000000a3','2026-12-15 10:00+02','إعطاء مسكن ومتابعة النزيف'),
('00000000-0000-0000-0000-0000000000a2','2026-12-15 12:00+02','تجهيز للعمليات');