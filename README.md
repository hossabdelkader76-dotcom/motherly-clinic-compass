# Motherly Clinic Compass — Obstetrics & Gynecology Management System

A bilingual (Arabic/English, RTL-aware) web app for running an obstetrics & gynecology department: doctors, nurses, patients, appointments, bills, and service pricing, with a separate interface per role.

## Roles

- **Admin** — department overview, doctors and case totals, nursing team, price list, patients, revenue and outstanding balances. Approves staff accounts.
- **Doctor** — own clinic schedule, today's appointments, own patients with full medical profile and bills.
- **Nurse** — daily tasks, inpatients and vital signs, nursing team shifts.
- **Patient** — own profile, next appointment, bills, and the service price list.

New accounts sign up as patients. Doctor/nurse access is requested at sign-up and only granted after admin approval — roles are enforced in the database (Row Level Security), not just hidden in the UI.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19, TanStack Router + Query) with SSR
- Tailwind CSS 4 + shadcn/ui
- [Supabase](https://supabase.com) — Auth, Postgres, Row Level Security
- Built with [Lovable](https://lovable.dev); database schema changes go through Lovable (see `AGENTS.md`)

## Running locally

Requires Node.js and npm.

```sh
git clone https://github.com/hossabdelkader76-dotcom/motherly-clinic-compass.git
cd motherly-clinic-compass
npm install
cp .env.example .env   # fill in your Supabase project values
npm run dev
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key — safe for the browser; RLS protects the data |
| `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` | Supabase project ref |

Never commit a service-role/secret key. `.env` is gitignored; only `.env.example` (names only) belongs in the repo.

## Scripts

```sh
npm run dev        # local development
npm run build      # production build
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm test           # Vitest
```

## Data note

The initial migration seeds demo doctors, nurses, services, and patients so the interfaces have something to show. **Remove the seeded demo records before using this with real patients** — invented medical records must never mix with real ones.
