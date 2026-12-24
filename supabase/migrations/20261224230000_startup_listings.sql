-- Startups that founders add themselves. One per account. Published listings,
-- contact email included, are visible to every signed-in user.
CREATE TABLE public.startup_listings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 100),
  founder_name text NOT NULL CHECK (char_length(founder_name) BETWEEN 1 AND 100),
  pitch text NOT NULL CHECK (char_length(pitch) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  industry text NOT NULL CHECK (char_length(industry) BETWEEN 1 AND 50),
  location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 100),
  round text NOT NULL CHECK (round IN ('Pre-seed','Seed','Series A','Later')),
  raising_usd bigint CHECK (raising_usd BETWEEN 1 AND 1000000000),
  website text NOT NULL DEFAULT ''
    CHECK (website = '' OR (website ~ '^https?://' AND char_length(website) <= 300)),
  github text NOT NULL DEFAULT ''
    CHECK (github = '' OR (github ~ '^https://github\.com/' AND char_length(github) <= 300)),
  contact_email text NOT NULL
    CHECK (contact_email ~ '^[^@\s?&]+@[^@\s?&]+\.[^@\s?&]+$' AND char_length(contact_email) <= 254),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX startup_listings_recent ON public.startup_listings (updated_at DESC) WHERE published;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.startup_listings TO authenticated;
GRANT ALL ON public.startup_listings TO service_role;
ALTER TABLE public.startup_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read published or own listing" ON public.startup_listings FOR SELECT TO authenticated
  USING (published OR auth.uid() = user_id);
CREATE POLICY "insert own listing" ON public.startup_listings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own listing" ON public.startup_listings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own listing" ON public.startup_listings FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
CREATE TRIGGER trg_startup_listings_updated BEFORE UPDATE ON public.startup_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
