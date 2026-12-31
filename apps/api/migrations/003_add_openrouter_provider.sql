ALTER TABLE user_ai_settings
  DROP CONSTRAINT IF EXISTS user_ai_settings_provider_check;

ALTER TABLE user_ai_settings
  ADD CONSTRAINT user_ai_settings_provider_check
  CHECK (provider IN ('gemini', 'openrouter', 'nvidia', 'openai_compatible'));
