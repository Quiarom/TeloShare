# Security Policy

TeLoShare is an open-source MVP with server-side wallet authentication. It is not yet production-ready security infrastructure; do not use it for highly sensitive production data until encryption, abuse controls, and external review are complete.

## Current security model

- Wallet identity uses a server-issued one-time challenge signed by the Solana wallet.
- Successful verification creates a short-lived HMAC session token.
- Drop authorization is enforced in trusted server-side API routes, not client-supplied RLS headers.
- Database access uses the Supabase service role only on the server.
- Direct public access to the `drops` table and storage bucket is removed; file access is mediated with short-lived signed URLs.
- Security events are recorded for authentication, share creation/read/open, proof updates, and denied access.

## Known limitations

- Content is not end-to-end encrypted; the service operator and database/storage provider can access plaintext content.
- Sessions are stateless and cannot yet be revoked before expiry.
- Distributed rate limiting and malware scanning are not implemented.
- Email-gated shares are disabled until email authentication exists end-to-end.
- Solana proof is optional and does not itself prove access control or confidentiality.

## Reporting a vulnerability

Please do not open a public issue for security reports. Contact the maintainer through GitHub privately or use GitHub Security Advisories for this repository.

Include:

- affected route/component, API endpoint, or migration;
- reproduction steps;
- impact and attack scenario;
- any suggested mitigation.

## Production hardening priorities

1. End-to-end encryption with per-recipient key wrapping.
2. Session revocation and refresh-token rotation.
3. Distributed rate limiting and abuse controls.
4. Malware scanning and stricter content-type validation.
5. External security review before production SaaS positioning.
