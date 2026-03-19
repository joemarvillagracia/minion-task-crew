-- User settings table: stores YouTrack credentials and AI config per user
CREATE TABLE IF NOT EXISTS public.user_settings (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  youtrack_url        text NOT NULL DEFAULT '',
  youtrack_token      text NOT NULL DEFAULT '',
  youtrack_project_id text NOT NULL DEFAULT '',
  youtrack_username   text NOT NULL DEFAULT '',
  ai_provider         text NOT NULL DEFAULT 'openai',
  ai_api_key          text NOT NULL DEFAULT '',
  ai_model            text NOT NULL DEFAULT 'gpt-4o',
  ai_base_url         text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security: users can only access their own row
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings"
  ON public.user_settings FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own settings"
  ON public.user_settings FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own settings"
  ON public.user_settings FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can delete own settings"
  ON public.user_settings FOR DELETE
  USING (auth.uid() = id);
