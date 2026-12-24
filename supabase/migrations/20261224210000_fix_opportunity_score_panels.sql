-- The scoring engine writes one row per axis: founder, market, idea, trust.
-- The original constraint only allowed founder/market/fit, so every insert was
-- rejected. 'fit' stays allowed so any existing rows remain valid.
ALTER TABLE public.opportunity_scores
  DROP CONSTRAINT IF EXISTS opportunity_scores_panel_check;
ALTER TABLE public.opportunity_scores
  ADD CONSTRAINT opportunity_scores_panel_check
  CHECK (panel IN ('founder', 'market', 'idea', 'trust', 'fit'));
