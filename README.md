# TeLoShare

**Comparte por link. Abre con wallet.**

TeLoShare turns text, code, images, and small files into clean links. Keep a share public when speed matters, or gate it to a specific Solana wallet when access matters.

[![CI](https://github.com/Quiarom/TeloShare/actions/workflows/ci.yml/badge.svg)](https://github.com/Quiarom/TeloShare/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Built on Solana](https://img.shields.io/badge/Built%20on-Solana-9945FF)](https://solana.com)

![TeLoShare landing](docs/assets/landing.png)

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
  │    └─ Supabase Postgres + Storage through the service role
  ├─ Wallet challenge/response: signed Solana message → short-lived HMAC session
  ├─ Browser SHA-256: content fingerprint calculated before upload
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

Requirements: Node.js 22+, pnpm, Supabase project. Phantom wallet is needed for the full wallet flow.

```bash
pnpm install
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and WALLET_SESSION_SECRET
supabase link --project-ref <project-ref>
supabase db push
pnpm dev
```

Open `http://localhost:5173`.

To verify a real backend end-to-end after configuring the server secrets and applying migrations:

```bash
pnpm dev
pnpm test:smoke http://localhost:5173
```

The smoke test uses an ephemeral Solana wallet, signs the authentication challenge, creates a public text share, reads it, lists it as sender, and deletes it.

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

A timed 90-second demo script lives in [docs/DEMO.md](docs/DEMO.md).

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
- basic audit events for auth, create, read, open, and denied access.

Still not production security infrastructure. Remaining gaps include end-to-end encryption, per-recipient key wrapping, distributed rate limiting, malware scanning, session revocation, and a formal external audit. Email-gated shares are disabled until email authentication is implemented end-to-end.

## Roadmap

- [x] Server-side wallet signature verification.
- [ ] End-to-end encrypted private shares.
- [ ] Code splitting and bundle optimization.
- [x] E2E coverage in CI.
- [ ] Expiration enforcement and automatic cleanup.
- [ ] ENS/SNS-style recipient identities.
- [ ] Public API and CLI.
- [ ] One-click deployment template.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
