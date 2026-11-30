# Security Policy

TeLoShare is currently an MVP. Do not use it for sensitive production data until wallet authentication and encryption are hardened.

## Known MVP limitation

Wallet-gated access currently relies on an `x-wallet-address` header sent by the client. This is suitable for demos but is not cryptographic authentication and can be spoofed.

## Reporting a vulnerability

Please do not open a public issue for security reports. Contact the maintainer through GitHub privately or use GitHub Security Advisories for this repository.

Include:

- affected route/component or migration;
- reproduction steps;
- impact and attack scenario;
- any suggested mitigation.

## Production hardening priorities

1. Verify Solana wallet signatures server-side.
2. Issue short-lived access tokens and bind RLS/storage access to verified claims.
3. Encrypt wallet-gated content end-to-end.
4. Add rate limits, abuse controls, audit logs, and file scanning.
