-- לוגו תמונה לכל חברת יוניקורן
-- הרצה חד-פעמית ב-SQL Editor, Role = postgres

ALTER TABLE public.unicorn_market_companies
  ADD COLUMN IF NOT EXISTS logo_url text;
