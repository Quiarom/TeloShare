# Security Policy

TeLoShare is an open-source MVP with server-side wallet authentication. It is not yet production-ready security infrastructure; do not use it for highly sensitive production data until encryption, abuse controls, and external review are complete. The project is migrating away from Supabase-specific infrastructure toward infrastructure-agnostic deployment with simple SQLite/filesystem self-hosting and optional managed adapters described in `docs/VPS_MIGRATION.md`.

## Current security model

- Wallet identity uses a server-issued one-time challenge signed by the Solana wallet.
- Successful verification creates a short-lived HMAC session token with a unique server-revocable identifier.
- Drop authorization is enforced in trusted server-side API routes, not client-supplied RLS headers.
- Database access uses the Supabase service role only on the server.
- Browser- and SDK-created content is encrypted by default with AES-GCM before upload; the key is carried only in the URL fragment (`#k=`) and is not sent to the API. Keys are cached in browser local storage so dashboard/receipt links remain usable on the same device.
- Direct public access to the `drops` table and storage bucket is removed; file access is mediated with short-lived signed URLs.
- Security events are recorded for authentication, share creation/read/open/expiration, proof updates, and denied access.
- Expired shares are blocked at authorization time and can be automatically deleted by the self-hosted cleanup scheduler or authenticated cron endpoint.

## Known limitations

- Titles, filenames, sizes, wallets, timestamps and plaintext content hashes remain visible metadata; hashes of short predictable content can enable confirmation attacks. Browser malware/XSS or device access can expose locally cached keys and session tokens.
- Revocation is per session; rotating `WALLET_SESSION_SECRET` remains the global kill switch.
- Distributed rate limiting and malware scanning are not implemented.
- Email-gated shares are disabled until email authentication exists end-to-end.
- Solana proof is optional and does not itself prove access control or confidentiality.


## Secret management for OSS/open-core

- The public repository must never contain live secrets. `.env.example` is documentation only.
- Runtime secrets belong in the deployment environment, a private infrastructure repository, or a secrets manager — never in the public product repo.
- Do not maintain a private fork for ordinary configuration. Keep the product public and deployment overlays private so the repos do not diverge.
- Enable GitHub secret scanning and push protection before announcement. Rotate any credential that ever appears in git history, CI logs, screenshots or issue comments.
- Production secrets must be server-only. Browser-exposed variables are public by definition, including any `VITE_` value.

## Reporting a vulnerability

Please do not open a public issue for security reports. Contact the maintainer through GitHub privately or use GitHub Security Advisories for this repository.

Include:

- affected route/component, API endpoint, or migration;
- reproduction steps;
- impact and attack scenario;
- any suggested mitigation.

## Production hardening priorities

1. Per-recipient key wrapping and metadata minimization.
2. Refresh-token rotation and broader abuse controls.
3. Distributed rate limiting and abuse controls.
4. Malware scanning and stricter content-type validation.
5. External security review before production SaaS positioning.
