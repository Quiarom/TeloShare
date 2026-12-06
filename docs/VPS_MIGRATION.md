# VPS migration plan

TeLoShare should become infrastructure-agnostic without over-engineering the first self-hosted release. Supabase should not be deleted: it can remain one optional backend adapter. The core product should also run with simpler building blocks.

## Recommended simple architecture

```text
Internet
  └─ Caddy 80/443
      └─ TeLoShare app/API container
          ├─ SQLite or PostgreSQL metadata adapter
          └─ filesystem or S3-compatible object adapter
```

For the first VPS deployment, prefer the simplest version:

- **Caddy** for automatic HTTPS.
- **SQLite** for metadata if a single VPS is enough.
- **Filesystem storage** inside a Docker volume for uploaded objects.
- Optional managed free tiers later: Neon/Postgres for metadata and Cloudflare R2/S3-compatible storage for objects.

A 1–2 GB VPS may be enough for an alpha using SQLite/filesystem. Choose **2 vCPU / 4 GB RAM / 80 GB NVMe** only if you want more operational headroom, Docker builds on the VPS or multiple services.

## Adapter model

The backend should expose two small interfaces:

- `DropStore`: challenges, drops, audit events and session-revocation metadata.
- `ObjectStore`: signed upload/download URLs or local mediated file responses, plus object deletion.

Possible implementations:

| Concern | Simple self-host | Managed/free-tier option | Existing optional adapter |
| --- | --- | --- | --- |
| Metadata | SQLite | Neon/Postgres, Turso/libsql | Supabase Postgres |
| Files | Docker volume filesystem | Cloudflare R2, Backblaze B2, S3 | Supabase Storage |
| HTTPS/proxy | Caddy | Caddy + Cloudflare DNS/proxy | Vercel |

This avoids both extremes: no forced Supabase/Appwrite dependency and no forced MinIO/PostgreSQL cluster for a small MVP.

## Migration phases

### Phase 1 — isolate storage/database access

Refactor current server code behind `DropStore` and `ObjectStore` without changing HTTP endpoints or SDK behavior. Keep the Supabase implementation as `SupabaseDropStore`/`SupabaseObjectStore`.

### Phase 2 — implement simple self-hosted adapters

- SQLite metadata adapter for single-node deployments.
- Filesystem object adapter using server-mediated downloads first; signed object URLs are optional optimization.
- Preserve the existing public API contract and SDK tests.

### Phase 3 — optional managed adapters

Add adapters only when needed:

- PostgreSQL adapter compatible with Neon or plain Postgres.
- S3-compatible object adapter compatible with R2/B2/S3.
- These adapters can share most SQL/S3 logic and should not change product behavior.

### Phase 4 — VPS compose stack

The public compose stack stays small:

- `app`
- `caddy` through the optional `public` profile
- one named volume for SQLite metadata and filesystem objects
- Caddy volumes for certificate state; a custom `FILE_STORAGE_ROOT` must stay as a normal directory under `/data` to be covered by the simple backup scripts, or have its own backup/restore mechanism

Postgres/MinIO are not mandatory services. They can be documented as scale-out options, not defaults.

## Required runtime secrets

Keep these outside git:

```bash
WALLET_SESSION_SECRET=
DATABASE_URL=        # only for managed/Postgres mode
S3_ACCESS_KEY=       # only for external object-storage mode
S3_SECRET_KEY=       # only for external object-storage mode
```

The app should fail closed at startup if required secrets for the selected adapter are absent.

## Operational baseline

- UFW: allow only 22/80/443.
- SSH keys only; disable password login.
- Automatic security updates.
- Caddy HTTPS only; never expose app/container ports publicly.
- Daily backup of the SQLite/database file and object volume, even if initially just encrypted off-VPS copies.
- Centralize logs enough to inspect auth failures, upload failures and deletion events.
- Enable GitHub secret scanning and push protection before public launch.

## Current state

The server routes persistence through `DropStore`/`ObjectStore` interfaces. Supabase remains an optional adapter, while SQLite metadata and filesystem object storage are implemented and smoke-tested end-to-end locally and in Docker Compose. Caddy HTTPS is available through the `public` Compose profile.

Backup/restore scripts and log rotation are implemented for the simple self-hosted mode. Remaining VPS hardening before a production public launch: external uptime monitoring against `/api/health`, host firewall setup, resource limits, and a real-domain smoke test.
