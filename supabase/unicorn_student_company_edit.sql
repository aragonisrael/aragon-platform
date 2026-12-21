-- תלמיד מעדכן רק את כרטיס החברה שלו ומוסיף דיווח מפגש.
-- אין עדכון של שווי, גיוס, סימול או חברה אחרת.
-- הרצה חד-פעמית ב-SQL Editor, Role = postgres

ALTER TABLE public.unicorn_market_companies
  ADD COLUMN IF NOT EXISTS story text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pitch text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.unicorn_investor_updates (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES public.unicorn_market_companies(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team_role text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unicorn_investor_role_check CHECK (team_role IN ('ceo', 'cto', 'cmo', 'cfo', 'founder'))
);

CREATE INDEX IF NOT EXISTS idx_unicorn_investor_company
  ON public.unicorn_investor_updates (company_id, created_at DESC);

ALTER TABLE public.unicorn_investor_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "unicorn_investor_read" ON public.unicorn_investor_updates;
CREATE POLICY "unicorn_investor_read"
  ON public.unicorn_investor_updates
  FOR SELECT
  TO anon, authenticated
  USING (true);

GRANT SELECT ON public.unicorn_investor_updates TO anon, authenticated;
GRANT ALL ON public.unicorn_investor_updates TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.unicorn_investor_updates_id_seq TO service_role;

CREATE OR REPLACE FUNCTION public.save_unicorn_company_profile(
  p_username text,
  p_password text,
  p_logo_url text,
  p_activity text,
  p_story text,
  p_pitch text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id bigint;
BEGIN
  SELECT m.company_id
  INTO v_company_id
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.password = p_password
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'הסיסמה לא נכונה, או שהחשבון לא משויך לחברה';
  END IF;

  IF p_logo_url IS NOT NULL AND length(p_logo_url) > 500000 THEN
    RAISE EXCEPTION 'הלוגו גדול מדי. נסו תמונה קטנה יותר';
  END IF;

  IF p_logo_url IS NOT NULL
     AND btrim(p_logo_url) <> ''
     AND p_logo_url NOT LIKE 'data:image/%' THEN
    RAISE EXCEPTION 'אפשר לשמור רק קובץ תמונה';
  END IF;

  UPDATE public.unicorn_market_companies
  SET
    logo_url = NULLIF(btrim(COALESCE(p_logo_url, '')), ''),
    blurb = left(btrim(COALESCE(p_activity, '')), 180),
    story = left(btrim(COALESCE(p_story, '')), 800),
    pitch = left(btrim(COALESCE(p_pitch, '')), 160)
  WHERE id = v_company_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_unicorn_meeting_update(
  p_username text,
  p_password text,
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
    AND u.password = p_password
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'הסיסמה לא נכונה, או שהחשבון לא משויך לחברה';
  END IF;

  INSERT INTO public.unicorn_investor_updates (company_id, user_id, team_role, body)
  VALUES (v_company_id, v_user_id, p_team_role, v_body);
END;
$$;

REVOKE ALL ON FUNCTION public.save_unicorn_company_profile(text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_unicorn_company_profile(text, text, text, text, text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.save_unicorn_meeting_update(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_unicorn_meeting_update(text, text, text, text) TO anon, authenticated;
