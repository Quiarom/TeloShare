# VPS migration plan

TeLoShare should move away from Supabase/Appwrite and become a conventional self-hostable application. The target is not a large distributed system: one VPS can run the MVP and early SaaS cohort if the boundaries are clean.

## Target architecture

```text
Internet
  └─ Caddy 80/443
      ├─ TeLoShare app/API container
      ├─ PostgreSQL container or volume-backed service
      └─ MinIO S3-compatible object storage
```

Recommended initial VPS: **2 vCPU / 4 GB RAM / 80 GB NVMe**. A 1–2 GB VPS can run a demo, but 4 GB gives headroom for Docker builds, PostgreSQL, MinIO and log growth.

## Why this stack

| Component | Replacement for | Reason |
| --- | --- | --- |
| PostgreSQL | Supabase database | Durable relational metadata, familiar SQL, easy backups |
| MinIO | Supabase Storage | S3-compatible signed upload/download URLs, self-hostable |
| Caddy | hosted reverse proxy | Automatic HTTPS, simple config, security headers |
| Docker Compose | Supabase local stack | One-command reproducible deployment on a VPS |

SQLite plus filesystem storage is a possible hobby/demo mode, but Postgres + MinIO is the better default because it matches multi-user production semantics and keeps the API close to the current implementation.

## Migration phases

### Phase 1 — isolate storage/database access

Before buying the VPS, refactor server code behind two interfaces:

- `DropStore`: challenge/session metadata, drops, audit events.
- `ObjectStore`: signed upload URLs, signed download URLs, object deletion.

The HTTP handlers and SDK contract should not change. This is the safest way to avoid breaking the working MVP.

### Phase 2 — implement self-hosted adapters

- PostgreSQL adapter using migrations owned by TeLoShare.
- MinIO/S3 adapter using the AWS/S3 SDK or a small signed-url implementation.
- Keep Supabase adapter temporarily as a compatibility path if useful, but do not make new features depend on Supabase-specific APIs.

### Phase 3 — VPS compose stack

Add production-oriented compose services:

- `app`
- `postgres` with named volume and healthcheck
- `minio` with named volume and console optional
- `caddy` with automatic HTTPS
- optional `backups` sidecar or host cron job

### Phase 4 — migration/cutover

1. Export existing drops/security events if any production data exists.
2. Import metadata into PostgreSQL.
3. Copy objects to MinIO preserving paths.
4. Run smoke tests against the VPS.
5. Switch DNS only after upload/download/access-denied/delete all pass.

## Required runtime secrets

These stay outside git:

```bash
POSTGRES_PASSWORD=
S3_ACCESS_KEY=
S3_SECRET_KEY=
WALLET_SESSION_SECRET=
```

The app should fail closed at startup if any required secret is absent.

## Operational baseline

- UFW: allow only 22/80/443.
- SSH keys only; disable password login.
- Automatic security updates.
- PostgreSQL dumps daily; object storage backed up or versioned.
- Caddy HTTPS only; never expose app/container ports publicly.
- Centralize logs enough to inspect auth failures, upload failures and deletion events.
- Configure secret scanning and push protection in GitHub before public launch.

## Current state

The current implementation is still Supabase-backed. This document is the migration target; do not buy infrastructure until Phase 1 has landed and the SDK/API contract is stable enough that the migration does not break integrators.
