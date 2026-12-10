-- Register a trial lead from Respond.io contact fields.
-- Make calls this with the service role key.
-- Run once in the Supabase SQL editor.

CREATE OR REPLACE FUNCTION public.register_trial_from_respond(
  p_phone TEXT,
  p_parent_name TEXT,
  p_student_name TEXT,
  p_student_grade TEXT,
  p_city TEXT,
  p_venue TEXT,
  p_day TEXT DEFAULT NULL,
  p_time TEXT DEFAULT NULL,
  p_needs_pickup BOOLEAN DEFAULT false,
  p_source TEXT DEFAULT 'whatsapp'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_city TEXT;
  clean_venue TEXT;
  day_num INT;
  start_minute INT;
  time_match TEXT[];
  match_count INT;
  chosen_id BIGINT;
  new_lead BIGINT;
  clean_source TEXT := lower(trim(COALESCE(p_source, 'whatsapp')));
BEGIN
  -- Strip Hebrew/ASCII quotes so מתנ״ס and מתנ"ס match the same venue.
  clean_city := regexp_replace(trim(COALESCE(p_city, '')), '[\"״׳'']+', '', 'g');
  clean_venue := regexp_replace(trim(COALESCE(p_venue, '')), '[\"״׳'']+', '', 'g');

  IF clean_city = '' OR clean_venue = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'missing city or venue');
  END IF;

  day_num := CASE
    WHEN p_day IS NULL OR trim(p_day) = '' THEN NULL
    WHEN p_day ~ 'ראשון|sunday' THEN 0
    WHEN p_day ~ 'שני|monday' THEN 1
    WHEN p_day ~ 'שלישי|tuesday' THEN 2
    WHEN p_day ~ 'רביעי|wednesday' THEN 3
    WHEN p_day ~ 'חמישי|thursday' THEN 4
    WHEN p_day ~ 'שישי|friday' THEN 5
    WHEN p_day ~ 'שבת|saturday' THEN 6
    WHEN trim(p_day) ~ '^[0-6]$' THEN trim(p_day)::INT
    ELSE NULL
  END;

  time_match := regexp_match(COALESCE(p_time, ''), '([0-2]?[0-9]):([0-5][0-9])');
  IF time_match IS NOT NULL THEN
    start_minute := time_match[1]::INT * 60 + time_match[2]::INT;
  END IF;

  WITH candidates AS (
    SELECT g.id
    FROM public.groups g
    WHERE g.is_active = true
      AND (
        regexp_replace(COALESCE(g.city, ''), '[\"״׳'']+', '', 'g') ILIKE clean_city
        OR regexp_replace(COALESCE(g.city, ''), '[\"״׳'']+', '', 'g') ILIKE '%' || clean_city || '%'
        OR clean_city ILIKE '%' || regexp_replace(COALESCE(g.city, ''), '[\"״׳'']+', '', 'g') || '%'
      )
      AND (
        regexp_replace(COALESCE(g.venue, ''), '[\"״׳'']+', '', 'g') ILIKE clean_venue
        OR regexp_replace(COALESCE(g.venue, ''), '[\"״׳'']+', '', 'g') ILIKE '%' || clean_venue || '%'
        OR clean_venue ILIKE '%' || regexp_replace(COALESCE(g.venue, ''), '[\"״׳'']+', '', 'g') || '%'
      )
      AND (day_num IS NULL OR g.day = day_num)
      AND (start_minute IS NULL OR g.start_min = start_minute)
  )
  SELECT COUNT(*), MIN(id)
  INTO match_count, chosen_id
  FROM candidates;

  IF match_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no matching group');
  END IF;

  IF match_count > 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'multiple groups', 'count', match_count);
  END IF;

  IF clean_source NOT IN ('whatsapp', 'phone', 'website') THEN
    clean_source := 'whatsapp';
  END IF;

  new_lead := public.register_trial_lead(
    chosen_id,
    p_student_name,
    p_student_grade,
    p_parent_name,
    p_phone,
    COALESCE(p_needs_pickup, false),
    clean_source,
    'respond'
  );

  RETURN jsonb_build_object('ok', true, 'lead_id', new_lead, 'group_id', chosen_id);
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('ok', false, 'error', SQLERRM);
END;
$$;

ALTER FUNCTION public.register_trial_from_respond(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT
) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.register_trial_from_respond(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.register_trial_from_respond(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT
) TO service_role;
