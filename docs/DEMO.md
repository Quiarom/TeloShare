# ProofDrop — 90-Second Demo Script

## Setup (before demo)
- Phantom wallet installed, connected to **Devnet**
- Have a second wallet address ready (for wallet-gated demo)
- App running: `pnpm dev` → http://localhost:5173
- Have a small image or PDF file ready to upload

---

## Script

### 0 — Hook (5s)
> "What if you could prove you sent exactly this file, to this wallet, at this exact time — without trusting any server?"

---

### 1 — Connect wallet (10s)
- Click **Connect Wallet** (top right)
- Select Phantom → Devnet
- Nav shows: **My Drops** + **Inbox**

---

### 2 — Create public text drop (20s)
- Click **New Drop**
- Mode: **Text**
- Paste any snippet: `console.log("hello ProofDrop")`
- Access: **Public Link**
- Click **Drop & Prove**
- Result screen shows:
  - Share link
  - SHA-256 hash
  - _(if Anchor deployed)_ Solana tx → View on Explorer

> "The hash was computed in-browser. The content never touched the blockchain."

---

### 3 — Open the drop (10s)
- Click the share link (or copy + open in new tab)
- Content visible immediately for public drop
- Click **Receipt** (top right of drop page)
- Show: Drop ID, sender wallet, content hash, status, timestamps

---

### 4 — Create wallet-gated file/image drop (20s)
- Back to **New Drop**
- Mode: **File** — drag in an image
- Access: **Wallet Gate**
- Recipient: paste the second wallet address
- Click **Drop & Prove**
- Copy the share link

---

### 5 — Open with wrong wallet (10s)
- Stay on current wallet → open the link
- App shows: "This drop is gated to another wallet."

- Switch Phantom to the recipient wallet
- Reload → content appears
- Status on dashboard/inbox updates to **opened**

---

### 6 — Show Receipt (10s)
- Click **Receipt** on the drop page
- Show all fields: sender, recipient, hash, access mode, status
- Click **Copy Proof** → JSON proof object copied
- _(if Anchor deployed)_ Click **View on Solana Explorer**

---

### 7 — Close (5s)
> "Off-chain: content in Supabase, accessible via signed URL. On-chain: the proof — sender wallet, recipient wallet, SHA-256 hash, timestamp. Two systems, one verifiable record."

---

## Key talking points

| Claim | Evidence shown |
|---|---|
| Content is hashed in-browser | SHA-256 shown before submit |
| Content never touches blockchain | Receipt shows only hash on-chain |
| Wallet-gated access works | Wrong wallet blocked, right wallet allowed |
| Tamper-proof receipt | Copy Proof JSON, verify hash independently |
| Works without Anchor deploy | Drop creates, receipt loads, warning shown |

---

## If Anchor is not deployed
The app works fully in offchain mode:
- Drops create normally
- Receipt loads with: "On-chain proof has not been recorded yet"
- No crash, no broken UI
- Deploy later with `bash scripts/deploy.sh`, set `VITE_PROOFDROP_PROGRAM_ID` in `.env`

---

## RLS note (for technical audience)
Supabase RLS enforces access at the database level:
- Public drops: readable by anyone
- Wallet-gated: readable only when `x-wallet-address` header matches `recipient_wallet`
- Sender reads own drops: same header pattern
- MVP caveat: header is client-supplied (not signed). Production path: Edge Function verifies Ed25519 signature → issues JWT.
