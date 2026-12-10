-- Run in Supabase SQL Editor AFTER the new build is live in the stores.
UPDATE public.app_version_config
SET
  latest_version = '1.9.2',
  updated_at = now()
WHERE id = 1;
