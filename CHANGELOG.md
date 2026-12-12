# Changelog

All notable changes to TeLoShare are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and pre-1.0 versions may include breaking changes.

## [Unreleased]

### Added

- Automatic deletion of expired share files and metadata through the self-hosted scheduler or authenticated `/api/cron/cleanup` endpoint.

## [0.1.0-alpha.0] - 2026-12-11

### Added

- Wallet challenge/response authentication with signed server-side sessions.
- Server-side session revocation and logout in the API, UI, and SDK.
- Wallet-gated and public drops with sender/recipient inbox APIs.
- Link-fragment end-to-end encryption for browser and SDK-created text/files.
- SDK helpers for AES-GCM link encryption and authenticated decryption.
- Adapter-based metadata/object storage architecture.
- SQLite metadata adapter and filesystem object storage adapter for simple self-hosting.
- Supabase adapter retained as an optional managed implementation.
- Docker Compose self-hosting profile with Caddy HTTPS, health checks, backup/restore scripts, and log rotation.
- SDK contract tests, live smoke tests, backend adapter tests, and Playwright flows.
- Open-source launch documentation, API documentation, deployment guide, SDK stability policy, and Apache-2.0 licensing.

### Security

- Content is encrypted client-side by default in the browser and SDK; keys travel only in URL fragments or caller-managed SDK values.
- Plaintext substitutions no longer pass SDK decryption as valid encrypted downloads.
- Server-side authorization no longer trusts browser-supplied wallet headers.
- Security limitations remain documented in `SECURITY.md`: metadata is visible, plaintext hashes can confirm predictable content, and link keys are bearer secrets.
