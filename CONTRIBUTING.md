# Contributing to TeLoShare

Thanks for contributing. TeLoShare is an MVP with a clear product direction: simple links first, wallet-gated access when identity matters, and optional Solana proof when provenance matters.

## Development setup

```bash
pnpm install
cp .env.example .env
supabase link --project-ref <project-ref>
supabase db push
pnpm dev
```

## Before opening a PR

```bash
pnpm lint
pnpm typecheck
pnpm build
```

If your change affects wallet access, storage, or the Anchor program, explain the security impact in the PR description.

## Good first contributions

- Route-level code splitting and bundle-size reduction.
- Playwright coverage for public and wallet-gated share flows.
- Server-side wallet signature verification design or implementation.
- End-to-end encryption design for private shares.
- UX copy, accessibility, mobile polish, and empty states.

## Style

- Keep changes focused and small.
- Match the existing React/TypeScript/Tailwind style.
- Do not commit secrets, private keys, Supabase service keys, or `.e2e-wallet.json`.
- Document honest limitations instead of hiding them.
