-- Migration: Create AI usage tracking table for rate limiting
-- Tracks daily AI usage per user for Kimi (paid) and DeepSeek (free) APIs

-- Create AI usage tracking table
CREATE TABLE IF NOT EXISTS ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  requests_today integer DEFAULT 0,
  tokens_today integer DEFAULT 0,
  provider text DEFAULT 'deepseek', -- 'kimi' for paid, 'deepseek' for free
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

-- Users can only view their own usage
CREATE POLICY "Users can view own AI usage" ON ai_usage
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own usage records
CREATE POLICY "Users can insert own AI usage" ON ai_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own usage records  
CREATE POLICY "Users can update own AI usage" ON ai_usage
  FOR UPDATE USING (auth.uid() = user_id);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date ON ai_usage(user_id, date);
CREATE INDEX IF NOT EXISTS idx_ai_usage_date ON ai_usage(date);

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_ai_usage_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS ai_usage_updated_at ON ai_usage;
CREATE TRIGGER ai_usage_updated_at
  BEFORE UPDATE ON ai_usage
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_usage_updated_at();

-- Optional: Create a function to clean up old usage records (older than 90 days)
CREATE OR REPLACE FUNCTION cleanup_old_ai_usage()
RETURNS void AS $$
BEGIN
  DELETE FROM ai_usage WHERE date < CURRENT_DATE - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- Comment on table
COMMENT ON TABLE ai_usage IS 'Tracks daily AI API usage per user for rate limiting. Kimi API for paid users, DeepSeek API for free users.';
