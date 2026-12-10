create table if not exists public.revoked_sessions (
  jti text primary key,
  wallet_address text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz not null default now()
);

create index if not exists idx_revoked_sessions_expires_at on public.revoked_sessions(expires_at);

alter table public.revoked_sessions enable row level security;
