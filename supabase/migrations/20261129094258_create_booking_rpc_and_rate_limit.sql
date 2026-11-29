/*
# Secure public booking: slot RPC, atomic booking RPC, rate-limit table

1. New Tables
- `public.booking_attempts` — rate-limit ledger for the public booking endpoint.
  - id uuid pk, business_id → businesses (cascade), ip_hash text (hashed client key, no raw IPs),
    attempted_at timestamptz default now().
  - RLS enabled with ZERO policies: anon and authenticated have no access at all.
  - Only service_role (Edge Function) may read/insert/delete.

2. New Functions (SECURITY DEFINER, fixed search_path, EXECUTE revoked from PUBLIC)
- `public.get_available_slots(p_business uuid, p_service uuid, p_date date)`
  Returns (slot_time text, available boolean) for one date. Verifies the service belongs
  to the business and is active, and the business is active. Based on business_settings
  (opening/closing, working_days jsonb 0=Sunday, slot_interval_min, booking_lead_hours,
  timezone) and existing appointments. Returns no customer data.
- `public.create_public_booking(p_business, p_service, p_date, p_time, p_full_name, p_phone,
  p_make, p_model, p_plate)` returns uuid (appointment id).
  Server-side validation only: service ∈ business & active; time interpreted in the
  business timezone; not in the past; respects booking_lead_hours; inside working day and
  hours; interval overlap with actual durations from `services` for statuses
  pending/confirmed/in_progress (canceled never blocks). Takes pg_advisory_xact_lock on
  the business BEFORE the availability check so concurrent bookings serialize. Customer is
  found/created strictly inside p_business by phone; customer_id is never accepted from
  the client. Vehicle optional, always linked to that customer. Appointment status
  'pending'. DST: nonexistent local times resolve shifted (caught by past/working-hour
  checks); ambiguous times resolve to the earlier instant.
- `public.check_booking_rate_limit(p_business uuid, p_key text, p_max int, p_window_min int)`
  returns boolean. Atomic via advisory lock on (business, key). Callable ONLY by service_role.

3. Security changes
- EXECUTE on all three functions revoked from PUBLIC/anon/authenticated;
  slots → anon + authenticated; booking + rate limit → service_role only.
- No RLS weakened; profiles/businesses guards untouched.

4. Notes
- Schema verified against information_schema before writing: business_settings(opening_time/
  closing_time text, working_days jsonb, slot_interval_min int, booking_lead_hours int,
  timezone text), appointments(scheduled_at timestamptz), services(duration_min int).
*/

-- ===== rate-limit ledger =====
CREATE TABLE IF NOT EXISTS public.booking_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_booking_attempts_lookup
  ON public.booking_attempts (ip_hash, business_id, attempted_at);

ALTER TABLE public.booking_attempts ENABLE ROW LEVEL SECURITY;
-- Intentionally NO policies: anon/authenticated get nothing.
REVOKE ALL ON public.booking_attempts FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.booking_attempts TO service_role;

-- ===== public: free slots for one date (no PII) =====
CREATE OR REPLACE FUNCTION public.get_available_slots(
  p_business uuid,
  p_service uuid,
  p_date date
)
RETURNS TABLE (slot_time text, available boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tz text;
  open_m int;
  close_m int;
  step_m int;
  lead_h int;
  working_days jsonb;
  biz_status text;
  svc_ok boolean;
  dow int;
  cur_m int;
  slot_start timestamptz;
  slot_end timestamptz;
  now_ts timestamptz;
BEGIN
  SELECT status INTO biz_status FROM public.businesses WHERE id = p_business;
  IF biz_status IS NULL OR biz_status <> 'active' THEN
    RETURN;
  END IF;

  SELECT true INTO svc_ok
  FROM public.services
  WHERE id = p_service AND business_id = p_business AND is_active;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT timezone, opening_time, closing_time, slot_interval_min, booking_lead_hours, working_days
  INTO tz, open_m, close_m, step_m, lead_h, working_days
  FROM public.business_settings
  WHERE business_id = p_business;
  IF NOT FOUND THEN
    tz := 'Europe/Moscow'; open_m := 9 * 60; close_m := 20 * 60; step_m := 60; lead_h := 0;
    working_days := '[0,1,2,3,4,5,6]'::jsonb;
  END IF;

  now_ts := now();
  dow := extract(dow FROM p_date)::int; -- 0 = Sunday
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(working_days) AS d
    WHERE d::int = dow
  ) THEN
    RETURN; -- non-working day: no slots
  END IF;

  cur_m := open_m;
  WHILE cur_m < close_m LOOP
    slot_start := ((p_date::timestamp + make_interval(mins => cur_m)) AT TIME ZONE tz);
    slot_end := slot_start + make_interval(mins => step_m);

    slot_time := lpad((cur_m / 60)::text, 2, '0') || ':' || lpad((cur_m % 60)::text, 2, '0');
    available :=
      slot_start >= now_ts + make_interval(hours => lead_h)
      AND NOT EXISTS (
        SELECT 1
        FROM public.appointments a
        JOIN public.services s2 ON s2.id = a.service_id
        WHERE a.business_id = p_business
          AND a.status IN ('pending', 'confirmed', 'in_progress')
          AND tstzrange(a.scheduled_at, a.scheduled_at + make_interval(mins => s2.duration_min), '[)')
              && tstzrange(slot_start, slot_end, '[)')
      );
    RETURN NEXT;

    cur_m := cur_m + step_m;
  END LOOP;
END;
$$;

-- ===== public: atomic booking creation =====
CREATE OR REPLACE FUNCTION public.create_public_booking(
  p_business uuid,
  p_service uuid,
  p_date date,
  p_time text,
  p_full_name text,
  p_phone text,
  p_make text DEFAULT NULL,
  p_model text DEFAULT NULL,
  p_plate text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tz text;
  open_m int;
  close_m int;
  step_m int;
  lead_h int;
  working_days jsonb;
  biz_status text;
  v_duration int;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
  v_dow int;
  v_customer_id uuid;
  v_vehicle_id uuid;
  v_appt_id uuid;
  v_close time;
BEGIN
  -- input validation
  IF p_time IS NULL OR p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN
    RAISE EXCEPTION 'INVALID_TIME';
  END IF;
  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF p_phone IS NULL OR btrim(p_phone) !~ '^\+?[0-9\s\-()]{5,20}$' THEN
    RAISE EXCEPTION 'INVALID_PHONE';
  END IF;

  -- business must exist and be active
  SELECT status INTO biz_status FROM public.businesses WHERE id = p_business;
  IF biz_status IS NULL THEN
    RAISE EXCEPTION 'BUSINESS_NOT_FOUND';
  END IF;
  IF biz_status <> 'active' THEN
    RAISE EXCEPTION 'BUSINESS_NOT_AVAILABLE';
  END IF;

  -- service must belong to this business and be active; duration from DB only
  SELECT duration_min INTO v_duration
  FROM public.services
  WHERE id = p_service AND business_id = p_business AND is_active;
  IF v_duration IS NULL THEN
    RAISE EXCEPTION 'SERVICE_NOT_FOUND';
  END IF;

  -- settings (with safe defaults)
  SELECT timezone, opening_time, closing_time, slot_interval_min, booking_lead_hours, working_days
  INTO tz, open_m, close_m, step_m, lead_h, working_days
  FROM public.business_settings
  WHERE business_id = p_business;
  IF NOT FOUND THEN
    tz := 'Europe/Moscow'; open_m := 9 * 60; close_m := 20 * 60; step_m := 60; lead_h := 0;
    working_days := '[0,1,2,3,4,5,6]'::jsonb;
  END IF;

  v_close := make_interval(mins => close_m)::time;
  v_slot_start := ((p_date::timestamp + (p_time::time)) AT TIME ZONE tz);
  v_slot_end := v_slot_start + make_interval(mins => v_duration);

  -- not in the past / not too soon
  IF v_slot_start < now() + make_interval(hours => lead_h) THEN
    RAISE EXCEPTION 'TOO_SOON';
  END IF;

  -- working day (0 = Sunday)
  v_dow := extract(dow FROM p_date)::int;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(working_days) AS d WHERE d::int = v_dow
  ) THEN
    RAISE EXCEPTION 'OUTSIDE_WORKING_HOURS';
  END IF;

  -- inside working hours: start >= opening, end <= closing
  IF (p_time::time) < (open_m || ':00')::time OR ((v_slot_end AT TIME ZONE tz)::time) > v_close THEN
    RAISE EXCEPTION 'OUTSIDE_WORKING_HOURS';
  END IF;

  -- serialize per business BEFORE availability check
  PERFORM pg_advisory_xact_lock(hashtextextended('af:' || p_business::text, 12345));

  -- overlap check with actual durations; canceled/completed never block
  IF EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.services s2 ON s2.id = a.service_id
    WHERE a.business_id = p_business
      AND a.status IN ('pending', 'confirmed', 'in_progress')
      AND tstzrange(a.scheduled_at, a.scheduled_at + make_interval(mins => s2.duration_min), '[)')
          && tstzrange(v_slot_start, v_slot_end, '[)')
  ) THEN
    RAISE EXCEPTION 'SLOT_TAKEN';
  END IF;

  -- find or create customer strictly within this business
  SELECT id INTO v_customer_id
  FROM public.customers
  WHERE business_id = p_business AND phone = btrim(p_phone);
  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (business_id, full_name, phone)
    VALUES (p_business, btrim(p_full_name), btrim(p_phone))
    RETURNING id INTO v_customer_id;
  END IF;

  -- optional vehicle, always linked to that customer
  IF p_make IS NOT NULL AND btrim(p_make) <> '' THEN
    INSERT INTO public.vehicles (business_id, customer_id, make, model, plate)
    VALUES (p_business, v_customer_id, btrim(p_make), coalesce(btrim(p_model), ''), coalesce(btrim(p_plate), ''))
    RETURNING id INTO v_vehicle_id;
  END IF;

  INSERT INTO public.appointments (business_id, customer_id, vehicle_id, service_id, scheduled_at, status)
  VALUES (p_business, v_customer_id, v_vehicle_id, p_service, v_slot_start, 'pending')
  RETURNING id INTO v_appt_id;

  RETURN v_appt_id;
END;
$$;

-- ===== service_role: atomic rate-limit check =====
CREATE OR REPLACE FUNCTION public.check_booking_rate_limit(
  p_business uuid,
  p_key text,
  p_max int,
  p_window_min int
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  -- serialize per (business, key) so parallel requests cannot slip past the limit
  PERFORM pg_advisory_xact_lock(hashtextextended('af-rl:' || p_business::text || ':' || p_key, 777));

  DELETE FROM public.booking_attempts
  WHERE business_id = p_business AND attempted_at < now() - interval '24 hours';

  SELECT count(*) INTO v_count
  FROM public.booking_attempts
  WHERE business_id = p_business
    AND ip_hash = left(p_key, 128)
    AND attempted_at > now() - make_interval(mins => p_window_min);

  IF v_count >= p_max THEN
    RETURN false;
  END IF;

  INSERT INTO public.booking_attempts (business_id, ip_hash) VALUES (p_business, left(p_key, 128));
  RETURN true;
END;
$$;

-- ===== EXECUTE grants =====
REVOKE EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_booking_rate_limit(uuid, text, int, int) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_booking_rate_limit(uuid, text, int, int) TO service_role;
