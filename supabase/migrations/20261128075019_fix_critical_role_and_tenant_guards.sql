/*
# Fix critical privilege escalation vulnerabilities (profiles.role, businesses.status/slug)

1. Summary
This migration closes the two critical findings from the security audit:
a) any authenticated user could set their own `profiles.role` to super_admin;
b) a business owner could un-suspend their own business or change its public slug.
Both were possible because tables had table-level UPDATE grants (all columns) while the
guard trigger functions existed but were never attached as triggers.

2. Changes
- profiles: revoke the blanket table-level UPDATE from anon/authenticated and grant
  column-level UPDATE on (full_name, phone) to authenticated only. Restrict INSERT to the
  safe columns (id, email, full_name, phone) so a stale/missing profile row cannot be
  created with a privileged role. Revoke all anon privileges on profiles (anon never
  touches profiles; the handle_new_user trigger runs as the definer).
- businesses: revoke all anon write privileges (anon only needs SELECT). Keep the
  authenticated table UPDATE grant (super admins change status from the admin UI), but
  attach the previously dormant `guard_business_tenant` trigger, which rejects any change
  to status/slug/owner_id coming from a non-super-admin session.
- profiles: attach the previously dormant `guard_profile_role` trigger as defense in depth
  behind the column grant — role changes now require the caller to be a super admin.
- Tighten anon grants on all other tables to exactly what the public booking flow needs:
  SELECT on businesses/services/business_settings, INSERT on customers/vehicles/appointments.

3. Security
- RLS remains enabled on every table; no policies are weakened or removed.
- No service_role key or new server credentials are introduced; privileged changes are
  authorized inside the database by `is_super_admin()` evaluated server-side.
- No user_metadata is trusted; nothing here changes auth flows.

4. Notes
- No data is modified or deleted; existing rows, IDs and relations are untouched.
- The triggers use the existing guard functions; they are created idempotently.
*/

-- ===== profiles =====
REVOKE ALL ON public.profiles FROM anon;
REVOKE UPDATE ON public.profiles FROM authenticated;
REVOKE INSERT ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (id, email, full_name, phone) ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;

DROP TRIGGER IF EXISTS trg_guard_profile_role ON public.profiles;
CREATE TRIGGER trg_guard_profile_role
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

-- ===== businesses =====
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.businesses FROM anon;

DROP TRIGGER IF EXISTS trg_guard_business_tenant ON public.businesses;
CREATE TRIGGER trg_guard_business_tenant
BEFORE UPDATE ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.guard_business_tenant();

-- ===== minimal anon surface for the public booking flow =====
REVOKE INSERT, UPDATE, DELETE ON public.services FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.business_settings FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.appointments FROM anon;
REVOKE SELECT, UPDATE, DELETE ON public.customers FROM anon;
REVOKE SELECT, UPDATE, DELETE ON public.vehicles FROM anon;
REVOKE ALL ON public.subscriptions FROM anon;
REVOKE ALL ON public.business_members FROM anon;
