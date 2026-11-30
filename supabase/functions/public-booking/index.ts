// Public booking endpoint: validates the request, enforces the rate limit and
// calls the create_public_booking SECURITY DEFINER RPC with the service role.
import { createClient } from 'npm:@supabase/supabase-js@^2.57.4';
import { Buffer } from 'node:buffer';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Fallback limits when no per-business config exists
const MAX_PER_IP_PER_HOUR = 5;
const MAX_PER_PHONE_PER_10MIN = 3;
const MAX_PER_BUSINESS_PER_HOUR = 120;

async function hashKey(value: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt}:${value}`)
  );
  return Buffer.from(digest).toString('hex');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const apiKey = req.headers.get('apikey') ?? '';
    if (!authHeader.startsWith('Bearer ') && !apiKey) {
      return json({ error: 'UNAUTHORIZED' }, 401);
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'INVALID_JSON' }, 400);
    }

    const { businessId, serviceId, date, time, fullName, phone, make, model, plate } = body as {
      businessId?: string;
      serviceId?: string;
      date?: string;
      time?: string;
      fullName?: string;
      phone?: string;
      make?: string;
      model?: string;
      plate?: string;
    };

    if (
      !businessId || !UUID_RE.test(businessId) ||
      !serviceId || !UUID_RE.test(serviceId) ||
      !date || !DATE_RE.test(date) ||
      !time || !TIME_RE.test(time) ||
      typeof fullName !== 'string' || !fullName.trim() ||
      typeof phone !== 'string' || !phone.trim()
    ) {
      return json({ error: 'INVALID_INPUT' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const ipSalt = Deno.env.get('BOOKING_IP_SALT') ?? 'autoflow-default-salt';

    // --- client identity for rate limiting ---
    // cf-connecting-ip is set by Cloudflare (which fronts Supabase) and cannot be
    // spoofed by the client; x-real-ip is set by the Supabase API gateway. If both
    // are missing we degrade to a shared key with a tighter fallback limit.
    const realIp = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? '';
    const hasReliableIp = realIp !== '';
    const ipKey = hasReliableIp
      ? await hashKey(realIp, ipSalt)
      : await hashKey('ip-unavailable', ipSalt);

    // --- rate limits (atomic, per business+key) ---
    const [ipOk, phoneOk, bizOk] = await Promise.all([
      supabase.rpc('check_booking_rate_limit', {
        p_business: businessId,
        p_key: `ip:${ipKey}`,
        p_max: hasReliableIp ? MAX_PER_IP_PER_HOUR : 2,
        p_window_min: 60,
      }),
      supabase.rpc('check_booking_rate_limit', {
        p_business: businessId,
        p_key: `phone:${await hashKey(phone.trim().replace(/[^0-9+]/g, ''), ipSalt)}`,
        p_max: MAX_PER_PHONE_PER_10MIN,
        p_window_min: 10,
      }),
      supabase.rpc('check_booking_rate_limit', {
        p_business: businessId,
        p_key: 'biz:global',
        p_max: MAX_PER_BUSINESS_PER_HOUR,
      }),
    ]);

    if (!ipOk.data || !phoneOk.data || !bizOk.data) {
      return json({ error: 'RATE_LIMITED' }, 429);
    }

    // --- create the booking atomically ---
    const { data, error } = await supabase.rpc('create_public_booking', {
      p_business: businessId,
      p_service: serviceId,
      p_date: date,
      p_time: time,
      p_full_name: fullName.trim().slice(0, 120),
      p_phone: phone.trim().slice(0, 20),
      p_make: typeof make === 'string' ? make.trim().slice(0, 60) : null,
      p_model: typeof model === 'string' ? model.trim().slice(0, 60) : null,
      p_plate: typeof plate === 'string' ? plate.trim().slice(0, 20) : null,
    });

    if (error) {
      const code = error.message?.trim() ?? '';
      const known = [
        'INVALID_TIME', 'INVALID_NAME', 'INVALID_PHONE', 'BUSINESS_NOT_FOUND',
        'BUSINESS_NOT_AVAILABLE', 'SERVICE_NOT_FOUND', 'TOO_SOON',
        'OUTSIDE_WORKING_HOURS', 'SLOT_TAKEN',
      ];
      if (known.includes(code)) {
        return json({ error: code }, 400);
      }
      return json({ error: 'INTERNAL' }, 500);
    }

    return json({ ok: true, appointmentId: data }, 200);
  } catch {
    return json({ error: 'INTERNAL' }, 500);
  }
});
