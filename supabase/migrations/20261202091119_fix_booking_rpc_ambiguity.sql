/*
# Fix column ambiguity in booking RPCs

1. Modified Functions
- `get_available_slots`, `create_public_booking`: settings columns are now read through
  aliases (`bs.timezone` etc.) into `v_`-prefixed variables. Previously PL/pgSQL raised
  `column reference "working_days" is ambiguous` because output-table column names
  (slot_time/available) and local variables collided with real columns.

2. Security
- No changes to grants: slots → anon + authenticated; create_public_booking →
  service_role only; EXECUTE revoked from PUBLIC otherwise.
*/

-- Corrected function bodies (also applied to the live database).
-- Later fix applied on top: opening_time/closing_time are text 'HH:MM' and are parsed
-- with split_part into integer minutes (migration fix_booking_rpc_time_parsing).
-- See that migration for the final function bodies; this file keeps the ambiguity fix.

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
AS $
DECLARE
  v_tz text;
  v_open_m int;
  v_close_m int;
  v_step_m int;
  v_lead_h int;
  v_working_days jsonb;
  biz_status text;
  svc_ok boolean;
  v_dow int;
  v_cur_m int;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
  v_now timestamptz;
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

  SELECT bs.timezone, bs.opening_time, bs.closing_time, bs.slot_interval_min, bs.booking_lead_hours, bs.working_days
  INTO v_tz, v_open_m, v_close_m, v_step_m, v_lead_h, v_working_days
  FROM public.business_settings bs
  WHERE bs.business_id = p_business;
  IF NOT FOUND THEN
    v_tz := 'Europe/Moscow'; v_open_m := 9 * 60; v_close_m := 20 * 60; v_step_m := 60; v_lead_h := 0;
    v_working_days := '[0,1,2,3,4,5,6]'::jsonb;
  END IF;

  v_now := now();
  v_dow := extract(dow FROM p_date)::int;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(v_working_days) AS d
    WHERE d::int = v_dow
  ) THEN
    RETURN;
  END IF;

  v_cur_m := v_open_m;
  WHILE v_cur_m < v_close_m LOOP
    v_slot_start := ((p_date::timestamp + make_interval(mins => v_cur_m)) AT TIME ZONE v_tz);
    v_slot_end := v_slot_start + make_interval(mins => v_step_m);

    slot_time := lpad((v_cur_m / 60)::text, 2, '0') || ':' || lpad((v_cur_m % 60)::text, 2, '0');
    available :=
      v_slot_start >= v_now + make_interval(hours => v_lead_h)
      AND NOT EXISTS (
        SELECT 1
        FROM public.appointments a
        JOIN public.services s2 ON s2.id = a.service_id
        WHERE a.business_id = p_business
          AND a.status IN ('pending', 'confirmed', 'in_progress')
          AND tstzrange(a.scheduled_at, a.scheduled_at + make_interval(mins => s2.duration_min), '[)')
              && tstzrange(v_slot_start, v_slot_end, '[)')
      );
    RETURN NEXT;

    v_cur_m := v_cur_m + v_step_m;
  END LOOP;
END;
$;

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
AS $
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
  v_close time;
BEGIN
  IF p_time IS NULL OR p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]
 THEN
    RAISE EXCEPTION 'INVALID_TIME';
  END IF;
  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF p_phone IS NULL OR btrim(p_phone) !~ '^\+?[0-9\s\-()]{5,20}
 THEN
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

  SELECT bs.timezone, bs.opening_time, bs.closing_time, bs.booking_lead_hours, bs.working_days
  INTO v_tz, v_open_m, v_close_m, v_lead_h, v_working_days
  FROM public.business_settings bs
  WHERE bs.business_id = p_business;
  IF NOT FOUND THEN
    v_tz := 'Europe/Moscow'; v_open_m := 9 * 60; v_close_m := 20 * 60; v_lead_h := 0;
    v_working_days := '[0,1,2,3,4,5,6]'::jsonb;
  END IF;

  v_close := make_interval(mins => v_close_m)::time;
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

  IF (p_time::time) < (v_open_m || ':00')::time OR ((v_slot_end AT TIME ZONE v_tz)::time) > v_close THEN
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
$;

REVOKE EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_public_booking(uuid, uuid, date, text, text, text, text, text, text) TO service_role;
