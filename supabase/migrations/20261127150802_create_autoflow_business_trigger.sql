/*
# AutoFlow membership automation on business creation

1. New Functions
- `public.handle_new_business()` — trigger: when a business row is inserted, automatically
  creates a `business_members` row for the owner (member_role = 'owner') and an empty
  `business_settings` row. This guarantees the "business owner" role always has tenant access
  and booking settings exist from day one.

2. Security
- Trigger is SECURITY DEFINER so the owner insert into business_members/business_settings
  succeeds even though the row does not exist yet at insert time.

3. Notes
- Runs on every new business regardless of who inserts (super admin onboarding, self-signup).
*/

CREATE OR REPLACE FUNCTION public.handle_new_business()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.business_members (business_id, user_id, member_role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (business_id, user_id) DO NOTHING;

  INSERT INTO public.business_settings (business_id)
  VALUES (NEW.id)
  ON CONFLICT (business_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_business_created ON public.businesses;
CREATE TRIGGER on_business_created
AFTER INSERT ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.handle_new_business();
