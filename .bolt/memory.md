# Project memory

## Product intent & audience

- AutoFlow: multi-tenant SaaS booking platform for auto-service businesses; Russian-language UI.
- Two admin tiers: business owners (own company) and super admins (platform: companies, users, tariffs).

## Brand personality & voice

- Russian UI; direct, helpful, instructional tone.

## Visual design & UX direction

- Vite + React + JSX, Tailwind, Lucide icons; `@/` alias → `src/` (per `.bolt/prompt`).
- Owner dashboard uses charts (recharts already in use on Обзор), filterable lists with status actions, company switcher in header.

## Decisions, constraints & rationale

- Roles: `business_owner`, `super_admin`; post-login redirect by role.
- Routes: `/login`, `/dashboard` (owner), `/super-admin` (super admin).
- Seed account `akadimagamayev@bk.ru` is `business_owner` only (super_admin promotion unconfirmed).
- Auth assumes DB-stored roles (backend details unconfirmed).

## Open questions & assumptions

- Awaiting user confirmation to start with «Клиенты».
- Tariffs/plans specifics on super-admin side unverified.