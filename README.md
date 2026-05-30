# ProofDrop

**Pastebin + LocalSend for Solana wallets.**

Drop text, images, or files. Get a shareable link. Record verifiable proof on Solana — the hash of your content, your wallet, and a timestamp — without ever storing the actual content on-chain.

---

## Quick Start

### 1. Prerequisites

- Node.js 18+, pnpm
- A Supabase project (free tier works)
- Phantom wallet (or any Solana wallet adapter compatible wallet)

### 2. Clone and install

```bash
git clone <repo>
cd ProofDrop
pnpm install
```

### 3. Set up environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Get your values from [supabase.com](https://supabase.com) → your project → **Settings → API**:

- `VITE_SUPABASE_URL` → Project URL
- `VITE_SUPABASE_ANON_KEY` → anon public key

### 4. Supabase setup

#### Database table

Run this SQL in your Supabase SQL editor (Dashboard → SQL Editor):

```sql
create table drops (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  content_type text not null check (content_type in ('text', 'image', 'file')),
  access_mode text not null default 'public' check (access_mode in ('public', 'wallet', 'email')),
  sender_wallet text not null,
  recipient_wallet text,
  recipient_email text,
  content_hash text not null,
  text_content text,
  storage_path text,
  file_name text,
  file_size bigint,
  status text not null default 'active' check (status in ('active', 'opened', 'expired')),
  expires_at timestamptz,
  solana_tx text,
  ai_summary text,
  ai_category text,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
```

#### Storage bucket

1. Go to **Storage** in your Supabase dashboard.
2. Create a new bucket named **`drops`**.
3. Set bucket visibility to **Private** (default).
4. Add a storage policy to allow authenticated/anon uploads (for MVP, open policy is fine):

```sql
-- Allow anyone to upload
create policy "allow uploads" on storage.objects
  for insert with check (bucket_id = 'drops');

-- Allow anyone to read (signed URLs handle access control)
create policy "allow reads" on storage.objects
  for select using (bucket_id = 'drops');
```

#### Row Level Security (optional for MVP)

The app passes the connected wallet via `x-wallet-address` header. For production, replace with proper JWT-based wallet verification.

### 5. Run locally

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Architecture

```
Browser                  Supabase                  Solana (devnet)
  │                          │                           │
  │── SHA-256(content) ──▶   │                           │
  │── INSERT drop row ──▶    │                           │
  │── upload file ──────▶    │ Storage (private bucket)  │
  │                          │                           │
  │── recordProof() ─────────────────────────────────▶  │
  │   (sends hash + wallet + drop_id to Anchor program)  │
  │◀─ tx signature ──────────────────────────────────── │
  │── UPDATE solana_tx ──▶   │                           │
```

**Content never touches the blockchain.** Only the SHA-256 hash, sender wallet, optional recipient wallet, and timestamp are stored on-chain.

---

## Deploying the Anchor Program

The Anchor program (`programs/proof_drop`) handles on-chain proof. **The app works without it** — on-chain proof just won't be recorded until deployed.

```bash
bash scripts/deploy.sh
```

See `scripts/deploy.sh` for manual steps and what to update after deploy.

Prerequisites for Anchor deploy:

```bash
# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# Install Anchor CLI
cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.0 anchor-cli

# Fund your devnet wallet
solana airdrop 2
```

---

## Demo Flow

1. Connect Phantom wallet (devnet)
2. Go to **New Drop**
3. Paste text or upload a file
4. Choose access: Public / Wallet Gate / Email Gate
5. Click **Drop & Prove**
6. Share the link
7. View the **Receipt** for proof details

---

## Known Issues / TODO

See `TODO.md` for production gaps.
