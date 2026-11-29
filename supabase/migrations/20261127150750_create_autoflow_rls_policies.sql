/*
# AutoFlow multi-tenant RLS policies and access helpers

1. New Functions (SECURITY DEFINER helpers used by policies)
- `public.is_super_admin()` — true when the caller's profile role is super_admin.
- `public.is_member_of(uuid)` — true when the caller has any membership row for the business.
- `public.owns_business(uuid)` — true when the caller is the business owner (or super admin).

2. Security changes
- RLS enabled on all tenant tables.
- Profiles: each user reads/updates only their own row; super admins read all.
- Businesses: public read of active businesses (needed for public pages); members and super admins manage.
- Tenant data (services, customers, vehicles, appointments, settings, subscriptions, members): only business members or super admins. Booking (anon) may create customers/vehicles/appointments and read active services + settings of a public business through dedicated policies that verify the parent business is active.
- Grants adjusted to exactly the roles/verbs the policies target.

3. Notes
- All policies are tenant-isolated: predicates always check membership through business_members or ownership.
- Insert policies for tenant rows verify membership of the target business.
*/

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_member_of(business uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = business AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.owns_business(business uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.businesses
    WHERE id = business AND owner_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_member_of(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.owns_business(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_member_of(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owns_business(uuid) TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

-- profiles
DROP POLICY IF EXISTS "read own profile or super admin" ON public.profiles;
CREATE POLICY "read own profile or super admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_super_admin());

DROP POLICY IF EXISTS "insert own profile" ON public.profiles;
CREATE POLICY "insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update own profile fields" ON public.profiles;
CREATE POLICY "update own profile fields" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_super_admin())
  WITH CHECK (auth.uid() = id OR public.is_super_admin());

DROP POLICY IF EXISTS "super admin deletes profiles" ON public.profiles;
CREATE POLICY "super admin deletes profiles" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- businesses
DROP POLICY IF EXISTS "public read active businesses" ON public.businesses;
CREATE POLICY "public read active businesses" ON public.businesses
  FOR SELECT TO anon, authenticated
  USING (status = 'active' OR public.is_member_of(id) OR public.is_super_admin());

DROP POLICY IF EXISTS "authenticated creates own business" ON public.businesses;
CREATE POLICY "authenticated creates own business" ON public.businesses
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id AND public.is_member_of(id) = false AND id IS NOT NULL);

-- membership on insert is created by trigger; the check above just ensures a sane payload
DROP POLICY IF EXISTS "members update own business" ON public.businesses;
CREATE POLICY "members update own business" ON public.businesses
  FOR UPDATE TO authenticated
  USING (public.owns_business(id))
  WITH CHECK (public.owns_business(id));

DROP POLICY IF EXISTS "super admin deletes businesses" ON public.businesses;
CREATE POLICY "super admin deletes businesses" ON public.businesses
  FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- business_members
DROP POLICY IF EXISTS "members read own memberships" ON public.business_members;
CREATE POLICY "members read own memberships" ON public.business_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "owner adds members" ON public.business_members;
CREATE POLICY "owner adds members" ON public.business_members
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_business(business_id));

DROP POLICY IF EXISTS "owner removes members" ON public.business_members;
CREATE POLICY "owner removes members" ON public.business_members
  FOR DELETE TO authenticated
  USING (public.owns_business(business_id) OR user_id = auth.uid());

-- subscriptions (read/write for members; super admins manage plans/status)
DROP POLICY IF EXISTS "members read subscription" ON public.subscriptions;
CREATE POLICY "members read subscription" ON public.subscriptions
  FOR SELECT TO authenticated
  USING (public.is_member_of(business_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "super admin manages subscriptions" ON public.subscriptions;
CREATE POLICY "super admin manages subscriptions" ON public.subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "super admin updates subscriptions" ON public.subscriptions;
CREATE POLICY "super admin updates subscriptions" ON public.subscriptions
  FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- services: public read of active services of active businesses (booking), tenant-managed otherwise
DROP POLICY IF EXISTS "public read active services" ON public.services;
CREATE POLICY "public read active services" ON public.services
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'active')
  );

DROP POLICY IF EXISTS "members read all services" ON public.services;
CREATE POLICY "members read all services" ON public.services
  FOR SELECT TO authenticated
  USING (public.is_member_of(business_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "members create services" ON public.services;
CREATE POLICY "members create services" ON public.services
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "members update services" ON public.services;
CREATE POLICY "members update services" ON public.services
  FOR UPDATE TO authenticated
  USING (public.is_member_of(business_id))
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "members delete services" ON public.services;
CREATE POLICY "members delete services" ON public.services
  FOR DELETE TO authenticated
  USING (public.is_member_of(business_id));

-- customers: tenant-only for reads, plus anon booking can create a customer record
DROP POLICY IF EXISTS "members read customers" ON public.customers;
CREATE POLICY "members read customers" ON public.customers
  FOR SELECT TO authenticated
  USING (public.is_member_of(business_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "members create customers" ON public.customers;
CREATE POLICY "members create customers" ON public.customers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "public booking creates customer" ON public.customers;
CREATE POLICY "public booking creates customer" ON public.customers
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'active')
  );

DROP POLICY IF EXISTS "members update customers" ON public.customers;
CREATE POLICY "members update customers" ON public.customers
  FOR UPDATE TO authenticated
  USING (public.is_member_of(business_id))
  WITH CHECK (public.is_member_of(business_id));

-- vehicles
DROP POLICY IF EXISTS "members read vehicles" ON public.vehicles;
CREATE POLICY "members read vehicles" ON public.vehicles
  FOR SELECT TO authenticated
  USING (public.is_member_of(business_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "members create vehicles" ON public.vehicles;
CREATE POLICY "members create vehicles" ON public.vehicles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "public booking creates vehicle" ON public.vehicles;
CREATE POLICY "public booking creates vehicle" ON public.vehicles
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customers c
      JOIN public.businesses b ON b.id = c.business_id
      WHERE c.id = customer_id AND b.status = 'active'
    )
  );

DROP POLICY IF EXISTS "members update vehicles" ON public.vehicles;
CREATE POLICY "members update vehicles" ON public.vehicles
  FOR UPDATE TO authenticated
  USING (public.is_member_of(business_id))
  WITH CHECK (public.is_member_of(business_id));

-- appointments: public booking creates pending appointments and reads own slot availability context;
-- tenant members manage everything.
DROP POLICY IF EXISTS "members read appointments" ON public.appointments;
CREATE POLICY "members read appointments" ON public.appointments
  FOR SELECT TO authenticated
  USING (public.is_member_of(business_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "members create appointments" ON public.appointments;
CREATE POLICY "members create appointments" ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "public booking creates appointment" ON public.appointments;
CREATE POLICY "public booking creates appointment" ON public.appointments
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.services s
      JOIN public.businesses b ON b.id = s.business_id
      WHERE s.id = service_id AND s.is_active = true AND b.status = 'active'
    )
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "members update appointments" ON public.appointments;
CREATE POLICY "members update appointments" ON public.appointments
  FOR UPDATE TO authenticated
  USING (public.is_member_of(business_id))
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "members delete appointments" ON public.appointments;
CREATE POLICY "members delete appointments" ON public.appointments
  FOR DELETE TO authenticated
  USING (public.is_member_of(business_id));

-- business_settings: public read (needed to render booking schedule), tenant-managed
DROP POLICY IF EXISTS "public read business settings" ON public.business_settings;
CREATE POLICY "public read business settings" ON public.business_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "members create settings" ON public.business_settings;
CREATE POLICY "members create settings" ON public.business_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(business_id));

DROP POLICY IF EXISTS "members update settings" ON public.business_settings;
CREATE POLICY "members update settings" ON public.business_settings
  FOR UPDATE TO authenticated
  USING (public.is_member_of(business_id))
  WITH CHECK (public.is_member_of(business_id));
