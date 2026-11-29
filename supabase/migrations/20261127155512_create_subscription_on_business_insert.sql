/*
# Auto-create a subscription for every new business

1. Modified Functions
- `public.handle_new_business()` — in addition to creating the owner membership and default
  business settings, the trigger now also creates a `subscriptions` row (plan = 'free',
  status = 'trialing') for each newly inserted business.

2. Security
- Trigger remains SECURITY DEFINER so the companion inserts succeed before the caller's
  membership row exists.

3. Notes
- Subscriptions created before this migration remain untouched; the Super Admin can still
  change plans manually.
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

  INSERT INTO public.subscriptions (business_id, plan, status)
  VALUES (NEW.id, 'free', 'trialing');

  RETURN NEW;
END;
$$;
