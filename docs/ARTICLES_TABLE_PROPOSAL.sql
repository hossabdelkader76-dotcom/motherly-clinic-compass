-- ============================================================================
-- ARTICLES TABLE PROPOSAL — patient-awareness library
-- ============================================================================
-- DO NOT apply by hand-editing drizzle/ or supabase/migrations/ (AGENTS.md:
-- Lovable manages the database). Give this file to Lovable and ask it to
-- create a migration with these changes, or paste it into the Supabase SQL
-- editor if you manage the project outside Lovable.
--
-- The frontend library (/library, /library/$slug, /library-admin) currently
-- reads clearly-marked SAMPLE articles from src/data/articles.ts. Once this
-- table exists, swap that module for Supabase queries with the same shape
-- and wire the admin panel form to insert/update.
-- ============================================================================

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in (
    'pregnancy-birth', 'womens-health', 'checkups', 'awareness'
  )),
  title_ar text not null,
  title_en text not null default '',
  summary_ar text not null default '',
  summary_en text not null default '',
  body_ar text not null default '',
  body_en text not null default '',
  image_url text,
  -- Journal / known medical body the article is based on. Required before
  -- publishing real content; samples say so explicitly.
  source text not null default 'TBD — add journal/medical body source',
  reviewer_name text,
  reviewer_id uuid references public.doctors (id) on delete set null,
  -- Patient statuses this article is relevant to, e.g. {'متابعة حمل'}.
  condition_tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.articles (category, status);
create index on public.articles (published_at desc);

alter table public.articles enable row level security;

-- Awareness content is public value (referral/discovery), so published
-- articles are readable signed-out; drafts are staff-only.
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
grant all on public.articles to service_role;

create policy "read published articles" on public.articles
  for select to anon, authenticated
  using (status = 'published' or (select public.is_staff((select auth.uid()))));

-- Doctors and admins write; only admins delete. (is_staff also includes
-- nurses, who should not publish medical content — hence explicit roles.)
create policy "doctor/admin insert articles" on public.articles
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'admin'))
    or (select public.has_role((select auth.uid()), 'doctor'))
  );
create policy "doctor/admin update articles" on public.articles
  for update to authenticated
  using (
    (select public.has_role((select auth.uid()), 'admin'))
    or (select public.has_role((select auth.uid()), 'doctor'))
  );
create policy "admin delete articles" on public.articles
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Keep updated_at honest:
create or replace function public.touch_articles_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger articles_updated_at
  before update on public.articles
  for each row execute function public.touch_articles_updated_at();

-- NOTE: do not seed fabricated medical articles. Seed only clearly-marked
-- samples (status 'draft') until reviewed content with real sources and a
-- named reviewing doctor is ready, mirroring src/data/articles.ts.
