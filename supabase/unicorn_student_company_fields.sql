-- שדות פרופיל החברה ודיווחים בלי סיסמה בכל שמירה.
-- התלמיד מזוהה לפי שם המשתמש המחובר, ורק על החברה שלו.
-- הרצה חד-פעמית ב-SQL Editor, Role = postgres

ALTER TABLE public.unicorn_market_companies
  ADD COLUMN IF NOT EXISTS vision text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS differentiation text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS palette text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS color_psychology text NOT NULL DEFAULT '';

DROP FUNCTION IF EXISTS public.save_unicorn_company_profile(text, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.save_unicorn_meeting_update(text, text, text, text);

CREATE OR REPLACE FUNCTION public.save_unicorn_company_profile(
  p_username text,
  p_logo_url text,
  p_icon text,
  p_activity text,
  p_story text,
  p_vision text,
  p_edge text,
  p_palette text,
  p_color_psychology text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id bigint;
  v_icon text := left(btrim(COALESCE(p_icon, '')), 8);
BEGIN
  SELECT m.company_id
  INTO v_company_id
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'החשבון לא משויך לחברה';
  END IF;

  IF p_logo_url IS NOT NULL AND length(p_logo_url) > 500000 THEN
    RAISE EXCEPTION 'הלוגו גדול מדי. נסו תמונה קטנה יותר';
  END IF;

  IF p_logo_url IS NOT NULL
     AND btrim(p_logo_url) <> ''
     AND p_logo_url NOT LIKE 'data:image/%' THEN
    RAISE EXCEPTION 'אפשר לשמור רק קובץ תמונה';
  END IF;

  IF v_icon = '' OR v_icon LIKE 'data:%' OR v_icon LIKE 'http%' THEN
    v_icon := '🦄';
  END IF;

  IF p_palette IS NOT NULL
     AND btrim(p_palette) <> ''
     AND btrim(p_palette) !~ '^#[0-9A-Fa-f]{6}(,#[0-9A-Fa-f]{6}){0,2}$' THEN
    RAISE EXCEPTION 'אפשר לבחור עד 3 צבעים';
  END IF;

  UPDATE public.unicorn_market_companies
  SET
    logo_url = NULLIF(btrim(COALESCE(p_logo_url, '')), ''),
    icon = v_icon,
    blurb = left(btrim(COALESCE(p_activity, '')), 180),
    story = left(btrim(COALESCE(p_story, '')), 800),
    vision = left(btrim(COALESCE(p_vision, '')), 300),
    differentiation = left(btrim(COALESCE(p_edge, '')), 300),
    palette = left(btrim(COALESCE(p_palette, '')), 32),
    color_psychology = left(btrim(COALESCE(p_color_psychology, '')), 500)
  WHERE id = v_company_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_unicorn_meeting_update(
  p_username text,
  p_team_role text,
  p_body text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id bigint;
  v_company_id bigint;
  v_body text := left(btrim(COALESCE(p_body, '')), 800);
BEGIN
  IF v_body = '' THEN
    RAISE EXCEPTION 'צריך לכתוב מה נעשה במפגש';
  END IF;

  IF p_team_role NOT IN ('ceo', 'cto', 'cmo', 'cfo', 'founder') THEN
    RAISE EXCEPTION 'תפקיד לא מוכר';
  END IF;

  SELECT u.id, m.company_id
  INTO v_user_id, v_company_id
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'החשבון לא משויך לחברה';
  END IF;

  INSERT INTO public.unicorn_investor_updates (company_id, user_id, team_role, body)
  VALUES (v_company_id, v_user_id, p_team_role, v_body);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_unicorn_meeting_update(
  p_username text,
  p_update_id bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id bigint;
  v_deleted int;
BEGIN
  SELECT m.company_id
  INTO v_company_id
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'החשבון לא משויך לחברה';
  END IF;

  DELETE FROM public.unicorn_investor_updates
  WHERE id = p_update_id
    AND company_id = v_company_id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  IF v_deleted = 0 THEN
    RAISE EXCEPTION 'הדיווח לא נמצא';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_unicorn_company_profile(text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_unicorn_company_profile(text, text, text, text, text, text, text, text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.save_unicorn_meeting_update(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_unicorn_meeting_update(text, text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.delete_unicorn_meeting_update(text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_unicorn_meeting_update(text, bigint) TO anon, authenticated;
