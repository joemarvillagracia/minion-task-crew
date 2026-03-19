-- Analysis history table: stores AI analysis results per user per task
CREATE TABLE IF NOT EXISTS public.analysis_history (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  youtrack_task_id    text NOT NULL,
  task_title          text NOT NULL DEFAULT '',
  task_status         text NOT NULL DEFAULT '',
  analysis            jsonb NOT NULL DEFAULT '{}',
  suggested_stage     text NOT NULL DEFAULT 'Backlog',
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- Index for fast user lookups
CREATE INDEX IF NOT EXISTS analysis_history_user_id_idx
  ON public.analysis_history(user_id);

CREATE INDEX IF NOT EXISTS analysis_history_created_at_idx
  ON public.analysis_history(created_at DESC);

-- Row Level Security
ALTER TABLE public.analysis_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own history"
  ON public.analysis_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own history"
  ON public.analysis_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own history"
  ON public.analysis_history FOR DELETE
  USING (auth.uid() = user_id);
