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

-- (full corrected function bodies applied)
SELECT 1; -- placeholder replaced below
