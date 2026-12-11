# SDK/API stability plan

`@teloshare/sdk` is alpha. The goal before public launch is not a frozen v1; it is a small contract that integrators can rely on while the backend migrates away from Supabase.

## Stable contract candidates

These should remain source-compatible through the VPS migration:

- `TeloShareClient.authenticate()`
- `createTextShare()`
- `createFileShare()`
- `getShare()`
- `listCreated()`
- `listReceived()`
- `markOpened()`
- `deleteShare()`
- `TeloShareError.status`

## Contract tests

Current tests cover:

- challenge/verify authentication;
- supplied-session reads for private shares;
- rollback when signed upload fails;
- refresh-and-retry after expired sessions.

Run locally:

```bash
pnpm test:sdk:unit
pnpm check:sdk:package
pnpm build:sdk
pnpm test:sdk http://localhost:5173
```

## Versioning policy before 1.0

- `0.1.x`: internal developer preview; breaking changes allowed but must be documented in release notes.
- `0.2.x`: public alpha after VPS migration and hosted validation.
- `0.x` minor releases may break behavior; patch releases must not.
- `1.0` only after encrypted-delivery and session-revocation behavior has production validation.

## Backend compatibility rule

HTTP endpoints should remain stable even if implementations change. Supabase/Postgres/MinIO are adapter details; SDK consumers should not need to know which backend is deployed.

## Publication requirements

Do not publish to npm until:

- hosted deployment passes the smoke suite;
- license and package metadata are final;
- API errors are consistent;
- changelog/release notes exist;
- package install size and emitted types are inspected.
