-- חשבון מסחר לחברת יוניקורן.
-- העברה מהתזרים ובחזרה, וקנייה ומכירה של מניות שלמות.
-- כל פעולה ממתינה, ורק מנהל הכספים מאשר.
-- הרצה חד-פעמית ב-SQL Editor, Role = postgres
-- אם מופיעה אזהרת RLS: Run and enable RLS

CREATE TABLE IF NOT EXISTS public.unicorn_broker_orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES public.unicorn_market_companies(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team_role text NOT NULL,
  kind text NOT NULL,
  symbol text NOT NULL DEFAULT '',
  shares integer NOT NULL DEFAULT 0,
  price numeric NOT NULL DEFAULT 0,
  amount numeric NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  reason text,
  decided_by bigint REFERENCES public.users(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unicorn_broker_role_check CHECK (team_role IN ('ceo', 'cto', 'cmo', 'cfo', 'founder')),
  CONSTRAINT unicorn_broker_kind_check CHECK (kind IN ('deposit', 'withdraw', 'buy', 'sell')),
  CONSTRAINT unicorn_broker_status_check CHECK (status IN ('pending', 'approved', 'rejected')),
  CONSTRAINT unicorn_broker_amount_check CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_unicorn_broker_company
  ON public.unicorn_broker_orders (company_id, created_at);

ALTER TABLE public.unicorn_broker_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "unicorn_broker_read" ON public.unicorn_broker_orders;
CREATE POLICY "unicorn_broker_read"
  ON public.unicorn_broker_orders
  FOR SELECT
  TO anon, authenticated
  USING (true);

GRANT SELECT ON public.unicorn_broker_orders TO anon, authenticated;
GRANT ALL ON public.unicorn_broker_orders TO service_role;

CREATE OR REPLACE FUNCTION public.request_unicorn_broker(
  p_username text,
  p_kind text,
  p_symbol text,
  p_shares integer,
  p_price numeric,
  p_amount numeric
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
  v_symbol text := upper(btrim(COALESCE(p_symbol, '')));
  v_shares integer := GREATEST(COALESCE(p_shares, 0), 0);
  v_price numeric := round(COALESCE(p_price, 0), 2);
  v_amount numeric := round(COALESCE(p_amount, 0), 2);
  v_raised numeric;
  v_ops numeric;
  v_deposits numeric;
  v_withdrawals numeric;
  v_pending_deposits numeric;
  v_buys numeric;
  v_sells numeric;
  v_pending_withdrawals numeric;
  v_pending_buys numeric;
  v_till numeric;
  v_cash numeric;
  v_held integer;
  v_title text;
  v_details text := '';
BEGIN
  IF p_kind NOT IN ('deposit', 'withdraw', 'buy', 'sell') THEN
    RAISE EXCEPTION 'פעולה לא מוכרת';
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

  SELECT COALESCE(raised_amount, 0) INTO v_raised
  FROM public.unicorn_market_companies WHERE id = v_company_id;

  SELECT COALESCE(SUM(amount), 0) INTO v_ops
  FROM public.unicorn_cash_requests
  WHERE company_id = v_company_id AND status = 'approved';

  SELECT
    COALESCE(SUM(amount) FILTER (WHERE kind = 'deposit' AND status = 'approved'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'withdraw' AND status = 'approved'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'deposit' AND status = 'pending'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'buy' AND status = 'approved'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'sell' AND status = 'approved'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'withdraw' AND status = 'pending'), 0),
    COALESCE(SUM(amount) FILTER (WHERE kind = 'buy' AND status = 'pending'), 0)
  INTO v_deposits, v_withdrawals, v_pending_deposits, v_buys, v_sells, v_pending_withdrawals, v_pending_buys
  FROM public.unicorn_broker_orders
  WHERE company_id = v_company_id;

  v_till := COALESCE(v_raised, 0) - COALESCE(v_ops, 0) - COALESCE(v_deposits, 0) + COALESCE(v_withdrawals, 0) - COALESCE(v_pending_deposits, 0);
  v_cash := COALESCE(v_deposits, 0) - COALESCE(v_withdrawals, 0) - COALESCE(v_buys, 0) + COALESCE(v_sells, 0) - COALESCE(v_pending_withdrawals, 0) - COALESCE(v_pending_buys, 0);

  IF p_kind IN ('deposit', 'withdraw') THEN
    IF v_amount < 0.01 THEN
      RAISE EXCEPTION 'צריך לרשום סכום';
    END IF;
    IF p_kind = 'deposit' AND v_amount > v_till + 0.001 THEN
      RAISE EXCEPTION 'אין מספיק יתרה בתזרים';
    END IF;
    IF p_kind = 'withdraw' AND v_amount > v_cash + 0.001 THEN
      RAISE EXCEPTION 'אין מספיק מזומן בחשבון המסחר';
    END IF;
    v_symbol := '';
    v_shares := 0;
    v_price := 0;
    v_title := CASE WHEN p_kind = 'deposit' THEN 'הפקדה לחשבון מסחר' ELSE 'משיכה לתזרים' END;
  ELSE
    IF v_symbol !~ '^[A-Z0-9.\-]{1,12}$' THEN
      RAISE EXCEPTION 'מניה לא מוכרת';
    END IF;
    IF v_shares < 1 THEN
      RAISE EXCEPTION 'אפשר לקנות רק מניות שלמות';
    END IF;
    IF v_price < 0.01 THEN
      RAISE EXCEPTION 'אין שער למניה';
    END IF;
    v_amount := round(v_shares * v_price, 2);
    IF p_kind = 'buy' AND v_amount > v_cash + 0.001 THEN
      RAISE EXCEPTION 'אין מספיק מזומן בחשבון המסחר';
    END IF;
    IF p_kind = 'sell' THEN
      SELECT
        COALESCE(SUM(shares) FILTER (WHERE kind = 'buy' AND status = 'approved'), 0)
        - COALESCE(SUM(shares) FILTER (WHERE kind = 'sell' AND status = 'approved'), 0)
        - COALESCE(SUM(shares) FILTER (WHERE kind = 'sell' AND status = 'pending'), 0)
      INTO v_held
      FROM public.unicorn_broker_orders
      WHERE company_id = v_company_id AND symbol = v_symbol;
      IF v_shares > COALESCE(v_held, 0) THEN
        RAISE EXCEPTION 'אין מספיק מניות למכירה';
      END IF;
    END IF;
    v_title := CASE WHEN p_kind = 'buy' THEN 'קניית ' ELSE 'מכירת ' END || v_symbol;
    v_details := v_shares || ' מניות · ' || trim(to_char(v_price, 'FM999999990.00'));
  END IF;

  INSERT INTO public.unicorn_broker_orders (
    company_id, user_id, team_role, kind, symbol, shares, price, amount, details, status
  )
  VALUES (
    v_company_id, v_user_id, v_role, p_kind, v_symbol, v_shares, v_price, v_amount, v_details, 'pending'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.decide_unicorn_broker(
  p_username text,
  p_order_id bigint,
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
  v_row public.unicorn_broker_orders%ROWTYPE;
  v_raised numeric;
  v_ops numeric;
  v_deposits numeric;
  v_withdrawals numeric;
  v_pending_deposits numeric;
  v_buys numeric;
  v_sells numeric;
  v_pending_withdrawals numeric;
  v_pending_buys numeric;
  v_till numeric;
  v_cash numeric;
  v_held integer;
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
    RAISE EXCEPTION 'רק מנהל הכספים יכול לאשר';
  END IF;

  SELECT * INTO v_row
  FROM public.unicorn_broker_orders
  WHERE id = p_order_id AND company_id = v_company_id;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'הבקשה לא נמצאה';
  END IF;

  IF p_status = 'rejected' AND v_reason = '' THEN
    RAISE EXCEPTION 'צריך לרשום סיבת דחייה';
  END IF;

  IF p_status = 'approved' AND v_row.status <> 'pending' THEN
    RAISE EXCEPTION 'הבקשה כבר טופלה';
  END IF;

  IF p_status = 'approved' THEN
    SELECT COALESCE(raised_amount, 0) INTO v_raised
    FROM public.unicorn_market_companies WHERE id = v_company_id;

    SELECT COALESCE(SUM(amount), 0) INTO v_ops
    FROM public.unicorn_cash_requests
    WHERE company_id = v_company_id AND status = 'approved';

    SELECT
      COALESCE(SUM(amount) FILTER (WHERE kind = 'deposit' AND status = 'approved'), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'withdraw' AND status = 'approved'), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'deposit' AND status = 'pending' AND id <> v_row.id), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'buy' AND status = 'approved'), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'sell' AND status = 'approved'), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'withdraw' AND status = 'pending' AND id <> v_row.id), 0),
      COALESCE(SUM(amount) FILTER (WHERE kind = 'buy' AND status = 'pending' AND id <> v_row.id), 0)
    INTO v_deposits, v_withdrawals, v_pending_deposits, v_buys, v_sells, v_pending_withdrawals, v_pending_buys
    FROM public.unicorn_broker_orders
    WHERE company_id = v_company_id;

    v_till := COALESCE(v_raised, 0) - COALESCE(v_ops, 0) - COALESCE(v_deposits, 0) + COALESCE(v_withdrawals, 0) - COALESCE(v_pending_deposits, 0);
    v_cash := COALESCE(v_deposits, 0) - COALESCE(v_withdrawals, 0) - COALESCE(v_buys, 0) + COALESCE(v_sells, 0) - COALESCE(v_pending_withdrawals, 0) - COALESCE(v_pending_buys, 0);

    IF v_row.kind = 'deposit' AND v_row.amount > v_till + 0.001 THEN
      RAISE EXCEPTION 'אין מספיק יתרה בתזרים';
    END IF;
    IF v_row.kind IN ('withdraw', 'buy') AND v_row.amount > v_cash + 0.001 THEN
      RAISE EXCEPTION 'אין מספיק מזומן בחשבון המסחר';
    END IF;
    IF v_row.kind = 'sell' THEN
      SELECT
        COALESCE(SUM(shares) FILTER (WHERE kind = 'buy' AND status = 'approved'), 0)
        - COALESCE(SUM(shares) FILTER (WHERE kind = 'sell' AND status = 'approved'), 0)
        - COALESCE(SUM(shares) FILTER (WHERE kind = 'sell' AND status = 'pending' AND id <> v_row.id), 0)
      INTO v_held
      FROM public.unicorn_broker_orders
      WHERE company_id = v_company_id AND symbol = v_row.symbol;
      IF v_row.shares > COALESCE(v_held, 0) THEN
        RAISE EXCEPTION 'אין מספיק מניות למכירה';
      END IF;
    END IF;
  END IF;

  UPDATE public.unicorn_broker_orders
  SET
    status = p_status,
    reason = CASE WHEN p_status = 'rejected' THEN v_reason ELSE NULL END,
    decided_by = CASE WHEN p_status = 'pending' THEN NULL ELSE v_user_id END,
    decided_at = CASE WHEN p_status = 'pending' THEN NULL ELSE now() END
  WHERE id = v_row.id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_unicorn_broker(text, text, text, integer, numeric, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_unicorn_broker(text, text, text, integer, numeric, numeric) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.decide_unicorn_broker(text, bigint, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.decide_unicorn_broker(text, bigint, text, text) TO anon, authenticated;
