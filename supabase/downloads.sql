-- Student download center. Files live in private Bunny Storage, not in this database.
-- Clients never read this table directly; Edge Functions use the service role.

CREATE TABLE IF NOT EXISTS public.downloads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('file', 'link')),
  file_path text,
  download_name text,
  link_url text,
  os text NOT NULL DEFAULT 'Windows',
  file_size_bytes bigint,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT downloads_link_url_chk CHECK (
    (kind = 'link' AND link_url IS NOT NULL AND length(trim(link_url)) > 0)
    OR (kind = 'file')
  )
);

CREATE INDEX IF NOT EXISTS downloads_sort_order_idx
  ON public.downloads (sort_order, id);

ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.downloads FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.downloads TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.downloads_id_seq TO service_role;

INSERT INTO public.downloads (name, description, kind, file_path, download_name, file_size_bytes, link_url, os, sort_order, is_visible)
SELECT * FROM (VALUES
  ('RPG Maker', 'בונים משחק תפקידים משלכם', 'file', 'RPG-Maker.zip', 'RPG-Maker.zip', 60335030, NULL, 'Windows', 1, true),
  ('OBS Studio', 'מקליטים את המסך ויוצרים סרטונים', 'file', 'OBS-Studio-29.1.3-Full-Installer-x64.exe', 'OBS-Studio-29.1.3-Full-Installer-x64.exe', 134083968, NULL, 'Windows', 2, true),
  ('Pivot Animator', 'יוצרים סרטון אנימציה עם דמויות', 'link', NULL, NULL, NULL, 'https://pivotanimator.net/Download.php', 'Windows', 3, true),
  ('Roblox', 'נכנסים לעולם של Roblox', 'file', 'RobloxPlayerLauncher.exe', 'RobloxPlayerLauncher.exe', 4919424, NULL, 'Windows', 4, true),
  ('SketchUp', 'בונים מודלים בתלת־ממד', 'file', 'sketchupmake-2017-2-2555-90782-en-x64.exe', 'sketchupmake-2017-2-2555-90782-en-x64.exe', 155205312, NULL, 'Windows', 5, true),
  ('Aragon VR', 'נכנסים למתחם המציאות המדומה של אראגון', 'link', NULL, NULL, NULL, 'https://www.aragon.co.il/aragonvr', 'Web', 6, true)
) AS seed(name, description, kind, file_path, download_name, file_size_bytes, link_url, os, sort_order, is_visible)
WHERE NOT EXISTS (SELECT 1 FROM public.downloads);
