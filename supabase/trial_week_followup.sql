-- Weekly trial follow-up: 7 days after registration, Sunday–Thursday only.
-- Hands the lead to Make, which sends template trial_followup and updates Respond lifecycle.
-- Run once in the Supabase SQL editor. Do not call the function until the Make scenario is on.

CREATE OR REPLACE FUNCTION public.sync_and_guard_trial_leads()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  app_username TEXT;
BEGIN
  IF NEW.attended_trial IS DISTINCT FROM OLD.attended_trial
     AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    IF NEW.attended_trial THEN
      NEW.status := 'after_class';
    ELSE
      NEW.status := 'before_class';
    END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.attended_trial IS NOT DISTINCT FROM OLD.attended_trial THEN
    IF NEW.status = 'after_class' THEN
      NEW.attended_trial := true;
    ELSIF NEW.status = 'before_class' THEN
      NEW.attended_trial := false;
    END IF;
  END IF;

  IF NEW.attended_trial IS DISTINCT FROM OLD.attended_trial THEN
    SELECT i.username INTO app_username
    FROM public.current_app_user_identity() i;
    NEW.attended_marked_at := timezone('utc', now());
    NEW.attended_marked_by := COALESCE(app_username, NEW.updated_by, NEW.attended_marked_by);
  END IF;

  IF current_user IN ('postgres', 'supabase_admin') OR public.is_staff_management() THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_staff_instructor() THEN
    RAISE EXCEPTION 'Not allowed to update trial lead';
  END IF;

  IF NOT public.can_access_trial_group(OLD.group_id) THEN
    RAISE EXCEPTION 'Instructor cannot update this group trial lead';
  END IF;

  IF NEW.parent_name IS DISTINCT FROM OLD.parent_name
    OR NEW.parent_phone IS DISTINCT FROM OLD.parent_phone
    OR NEW.student_full_name IS DISTINCT FROM OLD.student_full_name
    OR NEW.student_grade IS DISTINCT FROM OLD.student_grade
    OR NEW.needs_pickup_from_after_school IS DISTINCT FROM OLD.needs_pickup_from_after_school
    OR NEW.group_id IS DISTINCT FROM OLD.group_id
    OR NEW.trial_date IS DISTINCT FROM OLD.trial_date
    OR NEW.source_channel IS DISTINCT FROM OLD.source_channel
    OR NEW.notes IS DISTINCT FROM OLD.notes
    OR NEW.last_delivery_status IS DISTINCT FROM OLD.last_delivery_status
    OR NEW.last_delivery_error IS DISTINCT FROM OLD.last_delivery_error
    OR NEW.created_by IS DISTINCT FROM OLD.created_by
  THEN
    RAISE EXCEPTION 'Instructors can only update attendance fields';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (
      (NEW.attended_trial = true AND NEW.status = 'after_class')
      OR (NEW.attended_trial = false AND NEW.status = 'before_class')
    ) THEN
      RAISE EXCEPTION 'Instructors can only update attendance fields';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.send_trial_week_followups()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec RECORD;
  reg_link TEXT;
  group_link TEXT;
  today_dow INT;
BEGIN
  today_dow := EXTRACT(DOW FROM timezone('asia/jerusalem', now()))::INT;
  IF today_dow IN (5, 6) THEN
    RETURN;
  END IF;

  FOR rec IN
    SELECT
      tl.id,
      tl.parent_phone,
      tl.student_full_name,
      g.registration_url,
      g.whatsapp_group_url
    FROM public.trial_leads tl
    JOIN public.groups g ON g.id = tl.group_id
    WHERE tl.followup_sent_at IS NULL
      AND COALESCE(tl.parent_phone, '') <> ''
      AND tl.status NOT IN ('registered', 'not_interested')
      AND tl.created_at <= timezone('utc', now()) - interval '7 days'
      AND tl.created_at >= timezone('utc', now()) - interval '14 days'
    ORDER BY tl.id
  LOOP
    reg_link := COALESCE(NULLIF(trim(rec.registration_url), ''), 'https://aragon.co.il');
    group_link := COALESCE(NULLIF(trim(rec.whatsapp_group_url), ''), 'https://aragon.co.il');

    PERFORM net.http_post(
      url := 'https://hook.eu2.make.com/txr3i7ysier9iu7ap4kmm13st3abjfaa',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object(
        'lead_id', rec.id,
        'phone', rec.parent_phone,
        'student_name', COALESCE(NULLIF(trim(rec.student_full_name), ''), 'התלמיד/ה'),
        'registration_url', reg_link,
        'whatsapp_group_url', group_link
      )
    );

    UPDATE public.trial_leads
    SET status = 'after_class',
        followup_sent_at = timezone('utc', now()),
        updated_by = 'week_followup'
    WHERE id = rec.id
      AND followup_sent_at IS NULL;
  END LOOP;
END;
$$;

ALTER FUNCTION public.send_trial_week_followups() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.send_trial_week_followups() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_trial_week_followups() TO postgres;
