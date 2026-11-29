# Project memory

## Product intent & audience

- Multi-tenant SaaS platform for service businesses (booking/appointments, services, clients, settings per company).
- Two distinct admin tiers:
  - Business owners manage their own company.
  - Super admins manage the whole platform (companies, users, tariffs/plans).

## Brand personality & voice

- Russian-language UI and user-facing communication.
- Tone: direct, helpful, instructional.

## Visual design & UX direction

- Built on Vite + React + JSX, Tailwind CSS, Lucide React icons (per `.bolt/prompt`).
- Imports via `@/` alias → `src/`.
- Standard auth UX: header «Войти» link → `/login` → redirect to role-based dashboard.

## Decisions, constraints & rationale

- Role-based access control with roles: `business_owner`, `super_admin`.
- Routes:
  - `/login` — login page.
  - `/dashboard` — business owner panel (записи, услуги, клиенты, настройки).
  - `/super-admin` — platform super-admin panel (companies, users, tariffs).
- Seed account: `akadimagamayev@bk.ru` currently has `business_owner` only; lacks `super_admin`.
- Auth flow auto-redirects post-login based on role.

## Open questions & assumptions

- Whether to promote `akadimagamayev@bk.ru` to `super_admin` — pending user confirmation.
- Auth implementation detail (backend/DB or mock) not yet confirmed; assumes DB-stored roles.
- Tariffs/plans feature exists on super-admin side but specifics unverified.