/*
# Close anon DML on CRM tables

1. Modified Tables
- `customers`, `vehicles`, `appointments`: all INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER
  privileges removed from the anon role.

2. Security changes
- The public booking page no longer (and could not, since stage 1) write to these tables
  directly; all public writes go through the `create_public_booking` SECURITY DEFINER
  RPC and the `public-booking` Edge Function, which run as service_role.
- RLS policies are left intact; this only removes reachability from the anon role.
- The previous "anon booking insert" policies become dead (unreachable), which is
  intentional: they are superseded by the RPC path.

3. Notes
- service_role keeps full access (Edge Function needs it).
- Authenticated (business owners) keep their existing grants for the dashboard.
*/

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.customers FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.vehicles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.appointments FROM anon;
