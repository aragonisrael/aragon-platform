-- רכישות שנתיות לחברת יוניקורן: כל חבר צוות מבקש, רק מנהל הכספים מאשר.
-- הרצה חד-פעמית ב-SQL Editor, Role = postgres
-- אם מופיעה אזהרת RLS: Run and enable RLS

CREATE TABLE IF NOT EXISTS public.unicorn_cash_requests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES public.unicorn_market_companies(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team_role text NOT NULL,
  item_key text NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  reason text,
  decided_by bigint REFERENCES public.users(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unicorn_cash_role_check CHECK (team_role IN ('ceo', 'cto', 'cmo', 'cfo', 'founder')),
  CONSTRAINT unicorn_cash_status_check CHECK (status IN ('pending', 'approved', 'rejected')),
  CONSTRAINT unicorn_cash_item_check CHECK (item_key IN ('staff', 'campaigner', 'office', 'make', 'site', 'ads')),
  CONSTRAINT unicorn_cash_amount_check CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_unicorn_cash_company
  ON public.unicorn_cash_requests (company_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS unicorn_cash_open_item
  ON public.unicorn_cash_requests (company_id, item_key)
  WHERE status IN ('pending', 'approved');

ALTER TABLE public.unicorn_cash_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "unicorn_cash_read" ON public.unicorn_cash_requests;
CREATE POLICY "unicorn_cash_read"
  ON public.unicorn_cash_requests
  FOR SELECT
  TO anon, authenticated
  USING (true);

GRANT SELECT ON public.unicorn_cash_requests TO anon, authenticated;
GRANT ALL ON public.unicorn_cash_requests TO service_role;

CREATE OR REPLACE FUNCTION public.request_unicorn_purchase(
  p_username text,
  p_item_key text,
  p_sqm integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id bigint;
  v_company_id bigint;
  v_role text;
  v_sqm integer := GREATEST(COALESCE(p_sqm, 0), 0);
  v_amount numeric;
  v_title text;
  v_details text := '';
BEGIN
  IF p_item_key NOT IN ('staff', 'campaigner', 'office', 'make', 'site', 'ads') THEN
    RAISE EXCEPTION 'רכישה לא מוכרת';
  END IF;

  SELECT u.id, m.company_id, m.team_role
  INTO v_user_id, v_company_id, v_role
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'החשבון לא משויך לחברה';
  END IF;

  IF p_item_key = 'office' AND (v_sqm < 1 OR v_sqm > 999) THEN
    RAISE EXCEPTION 'צריך לרשום כמה מ״ר';
  END IF;

  v_amount := CASE p_item_key
    WHEN 'staff' THEN 80000
    WHEN 'campaigner' THEN 160000
    WHEN 'office' THEN v_sqm * 6000
    WHEN 'make' THEN 250000
    WHEN 'site' THEN 60000
    WHEN 'ads' THEN 40000
  END;

  v_title := CASE p_item_key
    WHEN 'staff' THEN 'עובד/ת נוסף'
    WHEN 'campaigner' THEN 'פרסום ושיווק'
    WHEN 'office' THEN 'משרד'
    WHEN 'make' THEN 'ייצור המוצר'
    WHEN 'site' THEN 'אתר לחברה'
    WHEN 'ads' THEN 'קמפיין פרסום'
  END;

  IF p_item_key = 'office' THEN
    v_details := v_sqm || ' מ״ר';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.unicorn_cash_requests
    WHERE company_id = v_company_id
      AND item_key = p_item_key
      AND status IN ('pending', 'approved')
  ) THEN
    RAISE EXCEPTION 'הרכישה הזו כבר ממתינה או אושרה';
  END IF;

  INSERT INTO public.unicorn_cash_requests (
    company_id, user_id, team_role, item_key, title, amount, details, status
  )
  VALUES (
    v_company_id, v_user_id, v_role, p_item_key, v_title, v_amount, v_details, 'pending'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.decide_unicorn_purchase(
  p_username text,
  p_request_id bigint,
  p_status text,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id bigint;
  v_company_id bigint;
  v_role text;
  v_row public.unicorn_cash_requests%ROWTYPE;
  v_raised numeric;
  v_spent numeric;
  v_reason text := left(btrim(COALESCE(p_reason, '')), 200);
BEGIN
  IF p_status NOT IN ('pending', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'סטטוס לא מוכר';
  END IF;

  SELECT u.id, m.company_id, m.team_role
  INTO v_user_id, v_company_id, v_role
  FROM public.users u
  JOIN public.unicorn_team_members m ON m.user_id = u.id
  WHERE u.username = btrim(p_username)
    AND u.role = 'unicorn_student'
    AND COALESCE(u.is_active, true)
  LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'החשבון לא משויך לחברה';
  END IF;

  IF v_role <> 'cfo' THEN
    RAISE EXCEPTION 'רק מנהל הכספים יכול לאשר הוצאה';
  END IF;

  SELECT *
  INTO v_row
  FROM public.unicorn_cash_requests
  WHERE id = p_request_id
    AND company_id = v_company_id;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'הבקשה לא נמצאה';
  END IF;

  IF p_status = 'rejected' AND v_reason = '' THEN
    RAISE EXCEPTION 'צריך לרשום סיבת דחייה';
  END IF;

  IF p_status = 'approved' AND v_row.status <> 'pending' THEN
    RAISE EXCEPTION 'הבקשה כבר טופלה';
  END IF;

  IF p_status = 'pending' AND EXISTS (
    SELECT 1
    FROM public.unicorn_cash_requests
    WHERE company_id = v_row.company_id
      AND item_key = v_row.item_key
      AND status IN ('pending', 'approved')
      AND id <> v_row.id
  ) THEN
    RAISE EXCEPTION 'כבר יש בקשה פתוחה לרכישה הזו';
  END IF;

  IF p_status = 'approved' THEN
    SELECT COALESCE(raised_amount, 0)
    INTO v_raised
    FROM public.unicorn_market_companies
    WHERE id = v_company_id;

    SELECT COALESCE(SUM(amount), 0)
    INTO v_spent
    FROM public.unicorn_cash_requests
    WHERE company_id = v_company_id
      AND status = 'approved'
      AND id <> v_row.id;

    IF COALESCE(v_raised, 0) < COALESCE(v_spent, 0) + v_row.amount THEN
      RAISE EXCEPTION 'אין מספיק יתרה בקופה';
    END IF;
  END IF;

  UPDATE public.unicorn_cash_requests
  SET
    status = p_status,
    reason = CASE WHEN p_status = 'rejected' THEN v_reason ELSE NULL END,
    decided_by = CASE WHEN p_status = 'pending' THEN NULL ELSE v_user_id END,
    decided_at = CASE WHEN p_status = 'pending' THEN NULL ELSE now() END
  WHERE id = v_row.id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_unicorn_purchase(text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_unicorn_purchase(text, text, integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.decide_unicorn_purchase(text, bigint, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.decide_unicorn_purchase(text, bigint, text, text) TO anon, authenticated;
