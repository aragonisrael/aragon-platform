-- Fill iOS App Store URL on the live config row
UPDATE public.app_version_config
SET
  ios_store_url = 'https://apps.apple.com/app/id6777690386',
  updated_at = now()
WHERE id = 1;
