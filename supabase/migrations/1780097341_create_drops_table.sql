/*
  # Create drops table for Te Lo Share

  1. New Tables
    - `drops`
      - `id` (uuid, primary key)
      - `title` (text, not null) — user-provided or AI-suggested title
      - `description` (text, nullable) — optional description
      - `content_type` (text) — 'text', 'image', or 'file'
      - `access_mode` (text) — 'public', 'wallet', or 'email'
      - `sender_wallet` (text) — sender's Solana pubkey
      - `recipient_wallet` (text, nullable) — for wallet-gated drops
      - `recipient_email` (text, nullable) — for email-gated drops
      - `content_hash` (text) — SHA-256 hex string of the content
      - `text_content` (text, nullable) — inline text content (text drops only)
      - `storage_path` (text, nullable) — Supabase Storage path (file/image drops)
      - `file_name` (text, nullable) — original file name
      - `file_size` (bigint, nullable) — file size in bytes
      - `status` (text) — 'active', 'opened', 'expired'
      - `expires_at` (timestamptz, nullable) — null means never expires
      - `solana_tx` (text, nullable) — Solana transaction signature
      - `ai_summary` (text, nullable) — AI-generated summary
      - `ai_category` (text, nullable) — AI-generated category
      - `created_at` (timestamptz) — creation timestamp
      - `opened_at` (timestamptz, nullable) — when recipient opened

  2. Security
    - Enable RLS on `drops` table
    - Policy: anyone can read public drops
    - Policy: sender can read their own drops (any access mode)
    - Policy: wallet-gated recipient can read drops sent to them
    - Policy: anyone can insert drops (sender identified by sender_wallet)
    - Policy: sender can update their own drops

  3. Indexes
    - Index on sender_wallet for dashboard queries
    - Index on recipient_wallet for inbox queries
    - Index on recipient_email for inbox queries
    - Index on status for filtering
*/

-- Create drops table
CREATE TABLE IF NOT EXISTS drops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  description text,
  content_type text NOT NULL CHECK (content_type IN ('text', 'image', 'file')),
  access_mode text NOT NULL CHECK (access_mode IN ('public', 'wallet', 'email')),
  sender_wallet text NOT NULL,
  recipient_wallet text,
  recipient_email text,
  content_hash text NOT NULL,
  text_content text,
  storage_path text,
  file_name text,
  file_size bigint,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'opened', 'expired')),
  expires_at timestamptz,
  solana_tx text,
  ai_summary text,
  ai_category text,
  created_at timestamptz DEFAULT now(),
  opened_at timestamptz
);

-- Enable RLS
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'drops' AND rowsecurity = true
  ) THEN
    ALTER TABLE drops ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Policy: anyone can read public, non-expired drops
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Public drops are readable by anyone'
  ) THEN
    CREATE POLICY "Public drops are readable by anyone"
      ON drops FOR SELECT
      TO anon, authenticated
      USING (
        access_mode = 'public'
        AND (expires_at IS NULL OR expires_at > now())
      );
  END IF;
END $$;

-- Policy: sender can always read their own drops
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Sender can read own drops'
  ) THEN
    CREATE POLICY "Sender can read own drops"
      ON drops FOR SELECT
      TO anon, authenticated
      USING (
        sender_wallet = current_setting('request.headers', true)::json->>'x-wallet-address'
      );
  END IF;
END $$;

-- Policy: wallet-gated recipient can read drops sent to them
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Wallet recipient can read gated drops'
  ) THEN
    CREATE POLICY "Wallet recipient can read gated drops"
      ON drops FOR SELECT
      TO anon, authenticated
      USING (
        access_mode = 'wallet'
        AND recipient_wallet = current_setting('request.headers', true)::json->>'x-wallet-address'
        AND (expires_at IS NULL OR expires_at > now())
      );
  END IF;
END $$;

-- Policy: email-gated recipient can read drops sent to them (via Supabase Auth email)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Email recipient can read gated drops'
  ) THEN
    CREATE POLICY "Email recipient can read gated drops"
      ON drops FOR SELECT
      TO authenticated
      USING (
        access_mode = 'email'
        AND recipient_email = auth.email()
        AND (expires_at IS NULL OR expires_at > now())
      );
  END IF;
END $$;

-- Policy: anyone can insert drops (sender wallet in body)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Anyone can create drops'
  ) THEN
    CREATE POLICY "Anyone can create drops"
      ON drops FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);
  END IF;
END $$;

-- Policy: sender can update their own drops
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Sender can update own drops'
  ) THEN
    CREATE POLICY "Sender can update own drops"
      ON drops FOR UPDATE
      TO anon, authenticated
      USING (
        sender_wallet = current_setting('request.headers', true)::json->>'x-wallet-address'
      )
      WITH CHECK (
        sender_wallet = current_setting('request.headers', true)::json->>'x-wallet-address'
      );
  END IF;
END $$;

-- Policy: recipient can update opened_at on drops sent to them
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'drops' AND policyname = 'Recipient can mark drop as opened'
  ) THEN
    CREATE POLICY "Recipient can mark drop as opened"
      ON drops FOR UPDATE
      TO anon, authenticated
      USING (
        (access_mode = 'wallet' AND recipient_wallet = current_setting('request.headers', true)::json->>'x-wallet-address')
        OR
        (access_mode = 'email' AND recipient_email = auth.email())
      )
      WITH CHECK (
        (access_mode = 'wallet' AND recipient_wallet = current_setting('request.headers', true)::json->>'x-wallet-address')
        OR
        (access_mode = 'email' AND recipient_email = auth.email())
      );
  END IF;
END $$;

-- Index: sender_wallet for dashboard queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'drops' AND indexname = 'idx_drops_sender_wallet'
  ) THEN
    CREATE INDEX idx_drops_sender_wallet ON drops(sender_wallet);
  END IF;
END $$;

-- Index: recipient_wallet for inbox queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'drops' AND indexname = 'idx_drops_recipient_wallet'
  ) THEN
    CREATE INDEX idx_drops_recipient_wallet ON drops(recipient_wallet);
  END IF;
END $$;

-- Index: recipient_email for inbox queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'drops' AND indexname = 'idx_drops_recipient_email'
  ) THEN
    CREATE INDEX idx_drops_recipient_email ON drops(recipient_email);
  END IF;
END $$;

-- Index: status for filtering
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'drops' AND indexname = 'idx_drops_status'
  ) THEN
    CREATE INDEX idx_drops_status ON drops(status);
  END IF;
END $$;