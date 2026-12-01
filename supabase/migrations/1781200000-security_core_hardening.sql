/*
  # Security core hardening

  Moves drop authorization out of client-supplied headers and into server-side
  API endpoints. Direct anon/authenticated access to drops and storage objects is
  removed; privileged access uses the service role only inside trusted server code.
*/

-- Remove legacy spoofable/header-based policies from drops.
DROP POLICY IF EXISTS "Public drops are readable by anyone" ON drops;
DROP POLICY IF EXISTS "Sender can read own drops" ON drops;
DROP POLICY IF EXISTS "Wallet recipient can read gated drops" ON drops;
DROP POLICY IF EXISTS "Email recipient can read gated drops" ON drops;
DROP POLICY IF EXISTS "Anyone can create drops" ON drops;
DROP POLICY IF EXISTS "Sender can update own drops" ON drops;
DROP POLICY IF EXISTS "Recipient can mark drop as opened" ON drops;

-- Keep RLS enabled with no public policies: direct table access is denied.
ALTER TABLE drops ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE drops FROM anon, authenticated;

-- Remove open storage policies. Signed URLs are minted only by trusted server code.
DROP POLICY IF EXISTS "Allow uploads to drops bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow reads from drops bucket" ON storage.objects;

-- Reduce active-content risk in uploaded files.
UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp',
  'application/pdf',
  'text/plain', 'text/csv', 'text/markdown', 'text/css',
  'application/json', 'application/xml',
  'application/zip', 'application/gzip', 'application/x-tar',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream',
  'audio/mpeg', 'audio/wav', 'audio/ogg',
  'video/mp4', 'video/webm'
]
WHERE id = 'drops';

-- One-time wallet authentication challenges.
CREATE TABLE IF NOT EXISTS wallet_challenges (
  nonce uuid PRIMARY KEY,
  wallet_address text NOT NULL,
  challenge text NOT NULL,
  ip_hash text,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE wallet_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE wallet_challenges FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_wallet_challenges_ip_created
  ON wallet_challenges(ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wallet_challenges_wallet_created
  ON wallet_challenges(wallet_address, created_at DESC);

-- Append-only security/audit event log for server-side operations.
CREATE TABLE IF NOT EXISTS security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  wallet_address text,
  drop_id uuid REFERENCES drops(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE security_events FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_security_events_created_at
  ON security_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_events_drop_id
  ON security_events(drop_id, created_at DESC);
