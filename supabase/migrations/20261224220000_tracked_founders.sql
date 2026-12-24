-- Founders a user has saved from Sourcing. founder_key matches the key used by
-- founder_scores, opportunity_scores, claims, founder_memory and investment_memos.
CREATE TABLE public.tracked_founders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  founder_key text NOT NULL,
  stage text NOT NULL DEFAULT 'Discovery'
    CHECK (stage IN ('Discovery','Screening','Diligence','Interview','Decision')),
  profile jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, founder_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tracked_founders TO authenticated;
GRANT ALL ON public.tracked_founders TO service_role;
ALTER TABLE public.tracked_founders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tracked founders" ON public.tracked_founders FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_tracked_founders_updated BEFORE UPDATE ON public.tracked_founders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
