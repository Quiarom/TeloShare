-- Supports ordered cleanup scans for expired drops.
create index if not exists idx_drops_expires_at on public.drops(expires_at);
