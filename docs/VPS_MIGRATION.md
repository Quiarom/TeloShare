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

Initial compose should stay small:

- `app`
- `caddy`
- named volume for SQLite/database files
- named volume for object files; a custom `FILE_STORAGE_ROOT` must also be backed by a persistent mount/volume

Postgres/MinIO should not be mandatory services. They can be documented as scale-out options, not defaults.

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

The current implementation is Supabase-backed, but the server now routes persistence through `DropStore`/`ObjectStore` interfaces with Supabase as the first adapter. SQLite metadata and filesystem object adapters now exist for simple self-hosting; the remaining critical piece is end-to-end smoke coverage and deployment hardening before finalizing the VPS stack.
