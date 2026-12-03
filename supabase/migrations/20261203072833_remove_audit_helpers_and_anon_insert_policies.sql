/*
# Remove audit leftovers and close direct anon inserts on CRM tables

1. Removed Functions
- `_audit_test`, `_audit_test_owner`, `_audit_test_regular_user`: temporary
  security-audit helpers left from an earlier audit phase. They were callable
  by anon and impersonated users via set_config — must not exist in production.

2. Security changes
- Dropped the legacy anon INSERT policies "public booking creates appointment",
  "public booking creates customer", "public booking creates vehicle" on
  appointments / customers / vehicles. Public booking now flows exclusively
  through the create_public_booking SECURITY DEFINER RPC, which validates
  slots, working hours and business status server-side. Direct anon inserts
  bypassing those checks are no longer possible; anon already has no other
  DML grants on these tables (revoked in migration 20261129094432).
- No effect on authenticated owners or super_admin workflows.
*/

DROP FUNCTION IF EXISTS public._audit_test();
DROP FUNCTION IF EXISTS public._audit_test_owner();
DROP FUNCTION IF EXISTS public._audit_test_regular_user();

DROP POLICY IF EXISTS "public booking creates appointment" ON public.appointments;
DROP POLICY IF EXISTS "public booking creates customer" ON public.customers;
DROP POLICY IF EXISTS "public booking creates vehicle" ON public.vehicles;
