-- App version gate config (single-row). Readable by everyone so login can check before auth.
-- After publishing a store build: UPDATE latest_version (and min_version only when forcing).

CREATE TABLE IF NOT EXISTS public.app_version_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  latest_version text NOT NULL,
  min_version text NOT NULL,
  ios_store_url text,
  android_store_url text,
  message text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_version_config ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.app_version_config TO anon, authenticated;

DROP POLICY IF EXISTS "app_version_config_public_select" ON public.app_version_config;
CREATE POLICY "app_version_config_public_select"
ON public.app_version_config
FOR SELECT
TO anon, authenticated
USING (true);

INSERT INTO public.app_version_config (
  id,
  latest_version,
  min_version,
  android_store_url,
  ios_store_url,
  message
) VALUES (
  1,
  '1.9.1',
  '1.0.0',
  'https://play.google.com/store/apps/details?id=co.il.aragon.app',
  'https://apps.apple.com/app/id6777690386',
  'יש עדכון חדש לאפליקציה. נא לעדכן לגרסה העדכנית.'
)
ON CONFLICT (id) DO NOTHING;
