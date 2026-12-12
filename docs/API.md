# TeLoShare API

Alpha HTTP API for wallet-aware verifiable delivery. The canonical TypeScript client is [`@teloshare/sdk`](../packages/sdk/README.md).

Base URL examples:

- local dev: `http://localhost:5173`
- deployed app: `https://your-deployment.example`

## Authentication

The API uses wallet challenge/response. Clients must not send a wallet address as proof of identity.

1. `POST /api/auth/challenge` with `{ "walletAddress": "<base58 wallet>" }`.
2. Sign `message` with the wallet using Solana `signMessage`.
3. `POST /api/auth/verify` with wallet, nonce and base64 signature.
4. Send the returned token as `Authorization: Bearer <token>`.

Challenges are one-time, expire quickly, and are rate limited. Sessions expire after one hour and can be revoked with `POST /api/auth/logout`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/challenge` | No | Create wallet signing challenge |
| `POST` | `/api/auth/verify` | No | Verify signature and issue session |
| `POST` | `/api/auth/logout` | Yes | Revoke the current session before expiry |
| `POST` | `/api/drops` | Yes | Create share metadata and signed upload target |
| `GET` | `/api/drops/:id` | Optional | Read a public share or an authorized private share |
| `DELETE` | `/api/drops/:id` | Yes, sender | Delete share metadata and stored file |
| `GET` | `/api/drops/mine` | Yes | List shares created by the wallet |
| `GET` | `/api/drops/inbox` | Yes | List shares addressed to the wallet |
| `POST` | `/api/drops/:id/open` | Yes, recipient | Mark wallet-gated share opened |
| `POST` | `/api/drops/:id/solana` | Yes, sender | Attach optional Solana proof transaction |
| `GET/POST` | `/api/cron/cleanup` | Cron bearer secret | Delete expired share objects and metadata |

## Create text share

```http
POST /api/drops
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Delivery note",
  "content_type": "text",
  "access_mode": "public",
  "content_hash": "<sha256 hex>",
  "text_content": "final deliverable",
  "expires_at": null
}
```

## Create file share

Create metadata first:

```json
{
  "title": "Final asset",
  "content_type": "file",
  "access_mode": "wallet",
  "recipient_wallet": "<recipient base58 wallet>",
  "content_hash": "<sha256 hex>",
  "file_name": "final.pdf",
  "file_size": 123456,
  "expires_at": null
}
```

For file/image content the response includes `upload.signedUrl`. Upload bytes directly to that URL using `PUT` multipart form data. If upload fails, clients should call `DELETE /api/drops/:id` to roll back the metadata; the SDK/high-level app already follows this lifecycle.

## Encryption envelope

Browser and SDK clients encrypt content client-side by default. Text uses a `TSE1.<iv>.<ciphertext>` base64url envelope; files use a binary `TSE1` magic prefix followed by a 12-byte AES-GCM IV and ciphertext/tag. Content keys are carried in URL fragments (`#k=`) and must not be sent to API endpoints. The API treats encrypted payloads as opaque data, while titles, filenames, sizes, wallets, timestamps, and plaintext hashes remain metadata.

## Authorization model

- Public, unexpired shares are readable without authentication.
- Wallet-gated shares are readable by sender or recipient with a valid session.
- Other users receive `404` rather than resource metadata.
- File bytes are exposed only through short-lived signed URLs minted by the server.
- Email-gated shares are currently disabled end-to-end.
- Expired shares are not readable; long-lived self-hosted deployments also schedule deletion, and `/api/cron/cleanup` is available when `CRON_SECRET` or `CLEANUP_CRON_SECRET` is configured. File/image cleanup is deferred by the signed-upload lifetime to avoid orphaning late uploads.

## Errors

Responses use JSON:

```json
{ "error": "Wallet authentication required" }
```

Common statuses: `400` invalid input, `401` authentication required/invalid, `403` authenticated but not authorized, `404` missing or not readable, `405` wrong method, `429` challenge rate limit, `500` server error.

## SDK example

```ts
import { TeloShareClient } from '@teloshare/sdk';

const client = new TeloShareClient({ baseUrl, wallet });

const { drop } = await client.createFileShare({
  title: 'Final delivery',
  file,
  fileName: 'final.pdf',
  accessMode: 'wallet',
  recipientWallet,
});

const fetched = await client.getShare(drop.id);
console.log(fetched.fileUrl);
```
