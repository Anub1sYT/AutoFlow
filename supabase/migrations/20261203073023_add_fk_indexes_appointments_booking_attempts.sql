/*
# Add covering indexes for unindexed foreign keys

1. Modified Tables (indexes only, no data or logic changes)
- `appointments`: new indexes on customer_id, service_id, vehicle_id — used by
  the overlap check in create_public_booking/get_available_slots and by
  dashboard joins; resolves advisor finding 0001_unindexed_foreign_keys.
- `booking_attempts`: new index on business_id (cascade deletes and per-business
  lookups).

2. Security
- None. RLS, policies and grants unchanged.
*/

CREATE INDEX IF NOT EXISTS idx_appointments_customer ON public.appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_service ON public.appointments(service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_vehicle ON public.appointments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_booking_attempts_business ON public.booking_attempts(business_id);
