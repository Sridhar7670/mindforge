CREATE TABLE IF NOT EXISTS user_ai_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  provider VARCHAR(32) NOT NULL DEFAULT 'gemini' CHECK (provider IN ('gemini', 'nvidia', 'openai_compatible')),
  model VARCHAR(120) NOT NULL DEFAULT 'gemini-2.0-flash',
  base_url TEXT NULL,
  api_key_encrypted TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
