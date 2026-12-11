# TeLoShare

**Comparte por link. Abre con wallet.**

TeLoShare turns text, code, images, and small files into clean links. Keep a share public when speed matters, or gate it to a specific Solana wallet when access matters.

[![CI](https://github.com/Quiarom/TeloShare/actions/workflows/ci.yml/badge.svg)](https://github.com/Quiarom/TeloShare/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-green.svg)](LICENSE)
[![Built on Solana](https://img.shields.io/badge/Built%20on-Solana-9945FF)](https://solana.com)

![TeLoShare demo](docs/assets/demo.webp)

## Why it exists

Files and snippets often get lost across WhatsApp, Telegram, Discord, and DMs. TeLoShare makes the link the product: one share, one URL, clear access rules, and a receipt when provenance matters.

The product is intentionally not “blockchain-first”. Solana is used where it adds leverage:

- wallet as identity instead of accounts and passwords;
- recipient-aware access for private shares;
- optional on-chain proof of hash, sender, recipient, timestamp, and status.

## Features

- Create shares from text, code, images, or small files.
- Copy a clean link and open it anywhere.
- Public links or wallet-gated access.
- Client-side SHA-256 content fingerprint.
- “My shares” and recipient inbox views.
- Share receipt with sender, recipient, status, hash, and optional Solana transaction.
- Server-side Solana wallet authentication with one-time signed challenges.
- Rollback-safe file share creation if upload fails.
- Simple SQLite/filesystem self-hosting, with Supabase retained as an optional managed adapter.
- Live API and SDK smoke tests for reproducible validation.
- Optional Anchor program proof on Solana devnet; the app still works off-chain if the program is not deployed.

## Product principles

1. **Fast before crypto.** Creating and opening a share must feel like a normal web product.
2. **Wallet gate when identity matters.** Public links remain available when they are enough.
3. **Content stays off-chain.** Solana stores proof metadata, not files.
4. **Proof should never block the core flow.** On-chain failure degrades gracefully.
5. **Honest security.** Cryptographic wallet authentication is required before private access; remaining gaps are documented explicitly.

## Architecture

```text
React/Vite client
  ├─ Server-side API routes: authentication, authorization, audit events
  │    ├─ DropStore metadata adapter: SQLite default or optional Supabase
  │    └─ ObjectStore file adapter: filesystem default or optional Supabase Storage
  ├─ Wallet challenge/response: signed Solana message → revocable HMAC session
  ├─ Browser/SDK AES-GCM: content encrypted before upload; key stays in # fragment
  ├─ Browser SHA-256: plaintext content fingerprint calculated before encryption
  └─ Solana devnet + Anchor program (optional): proof receipt for a drop
```

Main table: `drops` in `supabase/migrations`.

Frontend routes:

| Route | Purpose |
| --- | --- |
| `/` | Landing |
| `/create` | Create a share |
| `/drop/:dropId` | Open a share |
| `/receipt/:dropId` | Receipt and proof details |
| `/dashboard` | Sent shares |
| `/inbox` | Received shares |
| `/docs` | Product documentation |

## Quickstart

Requirements: Node.js 22+ and pnpm. Phantom wallet is needed for the browser wallet flow. Docker is optional for Compose; Supabase CLI is only needed when using the optional Supabase adapter.

```bash
pnpm install
cp .env.example .env
# Generate WALLET_SESSION_SECRET with at least 32 random characters
# The example defaults to local SQLite metadata + filesystem object storage
pnpm dev
```

Open `http://localhost:5173`.

Verify the real backend end-to-end:

```bash
pnpm test:smoke http://localhost:5173
```

The smoke test uses an ephemeral Solana wallet and verifies challenge signing, session verification, text shares, wallet-gated file upload/download, unauthenticated access denial, sender listing, and deletion.

For Docker self-hosted, Caddy HTTPS, and optional hosted Vercel/Supabase deployments, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## API and SDK

The HTTP API is documented in [docs/API.md](docs/API.md). Releases and npm publication are documented in [docs/RELEASING.md](docs/RELEASING.md) and [CHANGELOG.md](CHANGELOG.md). The OSS launch/open-core model is documented in [docs/OSS_LAUNCH.md](docs/OSS_LAUNCH.md), and the simple VPS/adapter migration target is in [docs/VPS_MIGRATION.md](docs/VPS_MIGRATION.md). An alpha TypeScript client lives in [`packages/sdk`](packages/sdk/README.md):

```ts
import { TeloShareClient } from '@teloshare/sdk';

const client = new TeloShareClient({ baseUrl, wallet });
const { drop } = await client.createTextShare({
  title: 'Delivery note',
  text: 'final deliverable',
});
```

Validate the SDK against a running backend with:

```bash
pnpm build:sdk
pnpm test:sdk http://localhost:5173
```


`VITE_PROOFDROP_PROGRAM_ID` can stay empty for off-chain-only mode. To deploy the optional Anchor proof program:

```bash
bash scripts/deploy.sh
# Copy the returned program ID into VITE_PROOFDROP_PROGRAM_ID and restart the frontend
```

## Scripts

```bash
pnpm dev          # start Vite plus local API middleware
pnpm build        # production build
pnpm lint         # ESLint
pnpm typecheck    # TypeScript project check
pnpm test:e2e     # Playwright E2E with mocked API
pnpm test:smoke   # live API smoke test against a running deployment
```

## Demo

A timed 90-second demo script lives in [docs/DEMO.md](docs/DEMO.md). Product/security strategy and spec-driven roadmap live in [docs/sdd](docs/sdd/README.md).

Short flow:

1. Connect a wallet.
2. Create a wallet-gated file share.
3. Copy the link.
4. Show the blocked state with the wrong wallet.
5. Open it with the recipient wallet.
6. Show the receipt and SHA-256 hash; show Solana proof if deployed.

## Security status

The original spoofable `x-wallet-address` model has been replaced by server-side wallet authentication:

- one-time wallet challenge/response with Solana message signatures;
- short-lived HMAC sessions;
- privileged database and storage access only in server-side API routes;
- direct anon/authenticated access to `drops` removed by RLS/privilege hardening;
- private file access through short-lived signed URLs;
- basic audit events for auth, create, read, open, delete, and denied access;
- rollback of metadata when file upload fails.

Browser and SDK shares use AES-GCM encryption by default with the key carried only in the URL fragment (`#k=`). Still not production security infrastructure: metadata remains visible, per-recipient key wrapping is pending, and distributed rate limiting, malware scanning and a formal external audit are still missing. Email-gated shares are disabled until email authentication is implemented end-to-end.

## Roadmap

- [x] Server-side wallet signature verification.
- [x] Browser/SDK end-to-end encryption using keys in URL fragments.
- [ ] Code splitting and bundle optimization.
- [x] E2E coverage in CI.
- [x] Expiration enforcement in API authorization.
- [ ] Automatic cleanup of expired content.
- [ ] ENS/SNS-style recipient identities.
- [x] Public API documentation and alpha TypeScript SDK.
- [ ] Stable SDK versioning and CLI.
- [x] Docker/self-hosted deployment baseline.
- [ ] One-click deployment template.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache-2.0](LICENSE)
