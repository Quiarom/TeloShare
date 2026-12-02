# OSS launch and open-core playbook

## License decision

Use **Apache License 2.0** for the OSS core and SDK.

Why not MIT: both are permissive, but Apache 2.0 adds an explicit patent grant and patent-retaliation language. That matters for infrastructure/security software and makes enterprise adoption easier. MIT is simpler, but Apache 2.0 is the better default for a developer-infrastructure project.

Why not AGPL/SSPL/Elastic License: they protect hosted-service revenue more aggressively, but they reduce adoption, create legal friction and can make the SDK unattractive. The preferred protection is architectural, not legal: keep only the hosted control plane, billing, team management and production deployment configuration private.

## Open-core boundary

Public repository:

- Web reference app.
- Core API implementation.
- SDK.
- Self-host compose stack with simple SQLite/filesystem defaults and optional managed adapters.
- Schema/migrations.
- Security model and verification tooling.

Private/hosted-only components:

- Billing and subscription state.
- Hosted tenant/org administration.
- Production secrets and infrastructure definitions.
- Managed rate-limit/abuse tuning.
- Paid analytics/audit retention features if added later.

This avoids the “private fork” trap. A private fork diverges and becomes hard to sync. Prefer one public product repo plus a small private deployment/config repository.

## Secrets in an open-source SaaS

Rules:

1. Never commit `.env`, wallet keys, service keys, database passwords or deployment credentials.
2. Keep runtime secrets in the hosting platform: VPS environment files with `0600` permissions, GitHub Actions secrets, or a secrets manager.
3. Use a private infrastructure repository for production compose overrides, Caddy config containing domains, backup credentials and host inventory.
4. For local development, commit only `.env.example` with empty values.
5. Rotate anything that was ever committed, pasted into CI logs or shared in a screenshot.
6. Enable GitHub secret scanning, push protection, Dependabot and private vulnerability reporting.
7. Consider Infisical/OpenBao later if multiple operators need shared secrets; a single-VPS MVP does not need that complexity.

## GitHub Pro / Developer Pack checklist

- Branch protection on `main`: require PR, passing CI and linear history if desired.
- Secret scanning + push protection.
- Dependabot version updates and security updates.
- Code scanning where available.
- Required CI workflow before merge.
- Private vulnerability reporting enabled.
- GitHub Pages disabled unless intentionally used.
- Repository topics: `solana`, `web3`, `file-sharing`, `typescript`, `sdk`, `selfhosted`, `security`.

## Launch checklist

Before public announcement:

- [ ] VPS/self-host migration at least documented; ideally implemented.
- [ ] Hosted demo passes create/open/download/delete flows.
- [ ] SDK unit tests and smoke test pass.
- [ ] Security limitations are explicit in README/SECURITY.md.
- [ ] README has demo GIF/WebP, architecture, quickstart and “why this exists”.
- [ ] License is Apache-2.0 and package metadata matches.
- [ ] CI is required and green.
- [ ] Secrets audit passes on full history.
- [ ] Issue templates and contributing guide are current.
- [ ] First release/tag exists, even if `v0.1.0-alpha.0`.

## Launch positioning

Do not position TeloShare as “secure Dropbox”. Position it as:

> Open-source verifiable delivery infrastructure for wallet-aware applications.

The initial audience is builders, freelancers and teams who need proof of what was delivered, to whom, and when — not generic consumer file transfer.
