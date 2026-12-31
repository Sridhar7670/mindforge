ALTER TABLE daily_challenges
  DROP CONSTRAINT IF EXISTS daily_challenges_selection_mode_check;

ALTER TABLE daily_challenges
  ADD CONSTRAINT daily_challenges_selection_mode_check
  CHECK (selection_mode IN ('deterministic', 'agent', 'fallback', 'user_choice'));
