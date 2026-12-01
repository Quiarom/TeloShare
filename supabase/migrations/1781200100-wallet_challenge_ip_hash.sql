-- Compatibility migration for databases that applied the first hardening migration before IP rate limiting was added.
ALTER TABLE wallet_challenges ADD COLUMN IF NOT EXISTS ip_hash text;
CREATE INDEX IF NOT EXISTS idx_wallet_challenges_ip_created
  ON wallet_challenges(ip_hash, created_at DESC);
