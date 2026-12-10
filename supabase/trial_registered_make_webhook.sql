-- Notify Make when any trial lead is created (admin, website, or Neo).
-- Make then sends the approved WhatsApp template trial_registered.
-- Requires pg_net. Run once in the Supabase SQL editor.

CREATE OR REPLACE FUNCTION public.notify_trial_registered()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  g RECORD;
  day_names TEXT[] := ARRAY['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  day_label TEXT := '';
  time_label TEXT := '';
  registration_link TEXT := 'https://aragon.co.il';
BEGIN
  SELECT name, city, venue, day, start_min, registration_url
  INTO g
  FROM public.groups
  WHERE id = NEW.group_id;

  IF g.day IS NOT NULL AND g.day >= 0 AND g.day <= 6 THEN
    day_label := day_names[g.day + 1];
  END IF;

  IF g.start_min IS NOT NULL THEN
    time_label := lpad((g.start_min / 60)::TEXT, 2, '0') || ':' || lpad((g.start_min % 60)::TEXT, 2, '0');
  END IF;

  IF COALESCE(trim(g.registration_url), '') <> '' THEN
    registration_link := trim(g.registration_url);
  END IF;

  PERFORM net.http_post(
    url := 'https://hook.eu2.make.com/8pjabxx6e79i0qeyns1iip58588crwl4',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object(
      'lead_id', NEW.id,
      'phone', NEW.parent_phone,
      'student_name', COALESCE(nullif(trim(NEW.student_full_name), ''), 'התלמיד/ה'),
      'group_name', COALESCE(nullif(trim(g.name), ''), 'החוג'),
      'city', COALESCE(nullif(trim(g.city), ''), 'העיר'),
      'venue', COALESCE(nullif(trim(g.venue), ''), 'המוקד'),
      'day', COALESCE(nullif(day_label, ''), 'היום'),
      'time', COALESCE(nullif(time_label, ''), 'השעה'),
      'registration_url', registration_link,
      'source', COALESCE(NEW.source_channel, '')
    )
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'trial_registered → Make webhook failed: %', SQLERRM;
    RETURN NEW;
END;
$$;

ALTER FUNCTION public.notify_trial_registered() OWNER TO postgres;

DROP TRIGGER IF EXISTS trg_trial_registered_make ON public.trial_leads;
CREATE TRIGGER trg_trial_registered_make
  AFTER INSERT ON public.trial_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_trial_registered();
