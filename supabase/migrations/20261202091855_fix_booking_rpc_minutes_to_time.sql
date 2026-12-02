/*
# Fix minutes-to-time comparison in create_public_booking

1. Modified Functions
- `create_public_booking`: working-hour boundaries compared using
  make_interval(mins => ...)::time instead of casting raw minute numbers as 'HH:MM'
  (which produced out-of-range values like "540:00").
- `get_available_slots` already works in integer minutes only — verified, no change.

2. Security
- No changes to grants or validation logic.
*/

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
  v_tz text;
  v_open_m int;
  v_close_m int;
  v_lead_h int;
  v_working_days jsonb;
  biz_status text;
  v_duration int;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
  v_dow int;
  v_customer_id uuid;
  v_vehicle_id uuid;
  v_appt_id uuid;
BEGIN
  IF p_time IS NULL OR p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN
    RAISE EXCEPTION 'INVALID_TIME';
  END IF;
  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF p_phone IS NULL OR btrim(p_phone) !~ '^\+?[0-9\s\-()]{5,20}$' THEN
    RAISE EXCEPTION 'INVALID_PHONE';
  END IF;

  SELECT status INTO biz_status FROM public.businesses WHERE id = p_business;
  IF biz_status IS NULL THEN
    RAISE EXCEPTION 'BUSINESS_NOT_FOUND';
  END IF;
  IF biz_status <> 'active' THEN
    RAISE EXCEPTION 'BUSINESS_NOT_AVAILABLE';
  END IF;

  SELECT duration_min INTO v_duration
  FROM public.services
  WHERE id = p_service AND business_id = p_business AND is_active;
  IF v_duration IS NULL THEN
    RAISE EXCEPTION 'SERVICE_NOT_FOUND';
  END IF;

  SELECT bs.timezone,
         split_part(bs.opening_time, ':', 1)::int * 60 + split_part(bs.opening_time, ':', 2)::int,
         split_part(bs.closing_time, ':', 1)::int * 60 + split_part(bs.closing_time, ':', 2)::int,
         bs.booking_lead_hours, bs.working_days
  INTO v_tz, v_open_m, v_close_m, v_lead_h, v_working_days
  FROM public.business_settings bs
  WHERE bs.business_id = p_business;
  IF NOT FOUND THEN
    v_tz := 'Europe/Moscow'; v_open_m := 9 * 60; v_close_m := 20 * 60; v_lead_h := 0;
    v_working_days := '[0,1,2,3,4,5,6]'::jsonb;
  END IF;

  v_slot_start := ((p_date::timestamp + (p_time::time)) AT TIME ZONE v_tz);
  v_slot_end := v_slot_start + make_interval(mins => v_duration);

  IF v_slot_start < now() + make_interval(hours => v_lead_h) THEN
    RAISE EXCEPTION 'TOO_SOON';
  END IF;

  v_dow := extract(dow FROM p_date)::int;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(v_working_days) AS d WHERE d::int = v_dow
  ) THEN
    RAISE EXCEPTION 'OUTSIDE_WORKING_HOURS';
  END IF;

  -- compare local wall-clock times as minutes since midnight (no raw-int casts)
  IF (p_time::time) < make_interval(mins => v_open_m)::time
     OR ((v_slot_end AT TIME ZONE v_tz)::time) > make_interval(mins => v_close_m)::time THEN
    RAISE EXCEPTION 'OUTSIDE_WORKING_HOURS';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('af:' || p_business::text, 12345));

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

  SELECT id INTO v_customer_id
  FROM public.customers
  WHERE business_id = p_business AND phone = btrim(p_phone);
  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (business_id, full_name, phone)
    VALUES (p_business, btrim(p_full_name), btrim(p_phone))
    RETURNING id INTO v_customer_id;
  END IF;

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

REVOKE EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) TO service_role;
