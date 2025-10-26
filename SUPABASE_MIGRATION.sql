-- SteganoText Pro - Supabase Migration
-- Run this SQL in your Supabase SQL Editor

-- Create encoded_messages table
CREATE TABLE IF NOT EXISTS encoded_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    cover_text TEXT NOT NULL,
    encoded_text TEXT NOT NULL,
    secret_message_hash TEXT,
    technique VARCHAR(50) NOT NULL,
    technique_params JSONB DEFAULT '{}'::jsonb,
    is_encrypted BOOLEAN DEFAULT FALSE,
    encryption_method VARCHAR(50),
    message_size_bytes INTEGER,
    capacity_used_percent DECIMAL(5,2),
    detection_risk VARCHAR(20),
    ai_recommended BOOLEAN DEFAULT FALSE,
    ai_confidence DECIMAL(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create decoded_messages table
CREATE TABLE IF NOT EXISTS decoded_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    encoded_text TEXT NOT NULL,
    decoded_message TEXT,
    detected_technique VARCHAR(50),
    detection_confidence DECIMAL(5,2),
    auto_detected BOOLEAN DEFAULT FALSE,
    decode_status VARCHAR(20),
    error_message TEXT,
    decode_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE encoded_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE decoded_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for encoded_messages
CREATE POLICY "Users can view own encodings"
  ON encoded_messages FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own encodings"
  ON encoded_messages FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own encodings"
  ON encoded_messages FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for decoded_messages
CREATE POLICY "Users can view own decodings"
  ON decoded_messages FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own decodings"
  ON decoded_messages FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own decodings"
  ON decoded_messages FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_encoded_messages_user_id ON encoded_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_encoded_messages_created_at ON encoded_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_encoded_messages_technique ON encoded_messages(technique);

CREATE INDEX IF NOT EXISTS idx_decoded_messages_user_id ON decoded_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_decoded_messages_created_at ON decoded_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_decoded_messages_technique ON decoded_messages(detected_technique);

-- Grant permissions (already handled by RLS, but explicit is good)
GRANT ALL ON encoded_messages TO authenticated;
GRANT ALL ON decoded_messages TO authenticated;
