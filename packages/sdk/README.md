# @teloshare/sdk

Alpha TypeScript client for TeLoShare wallet-aware verifiable delivery APIs.

## Install

```bash
npm install @teloshare/sdk
# or
pnpm add @teloshare/sdk
```

Requires Node.js 22+ or a modern browser runtime with `fetch`, WebCrypto, `Blob` and `FormData`.

## Quickstart

```ts
import { TeloShareClient } from '@teloshare/sdk';

const client = new TeloShareClient({
  baseUrl: 'https://your-deployment.example',
  wallet, // object with publicKey and signMessage
});

const { drop, shareUrl, encryptionKey } = await client.createTextShare({
  title: 'Delivery note',
  text: 'Final deliverable v1',
  accessMode: 'wallet',
  recipientWallet: '7xKX...',
});

console.log(shareUrl);
```

The returned `shareUrl` contains the content key in its `#k=` fragment. Treat the full URL and `encryptionKey` as bearer secrets.

## Files

```ts
import { decryptBlobFromLink } from '@teloshare/sdk';

const created = await client.createFileShare({
  title: 'Audit report',
  fileName: 'audit.pdf',
  file: pdfBlob,
});

const share = await client.getShare(created.drop.id);
const encrypted = await fetch(share.fileUrl!).then((response) => response.blob());
const plaintext = await decryptBlobFromLink(encrypted, created.encryptionKey!);
```

## Encryption

`createTextShare` and `createFileShare` encrypt content with AES-GCM before sending it to the API. The decryption key is returned as `encryptionKey` and embedded in the `shareUrl` fragment (`#k=`); it is never sent as an HTTP request parameter. Pass `encrypt: false` only when you intentionally need legacy plaintext behavior.

Use `decryptTextFromLink` or `decryptBlobFromLink` with `encryptionKey` to decrypt SDK-created content. The decryption helpers throw when the encrypted envelope is missing or authentication fails.

Visible metadata still includes title, filename, file size, wallets, timestamps, and plaintext content hash. Do not use titles or filenames that leak sensitive information.

## Sessions and errors

```ts
await client.authenticate();
client.getSessionToken();
client.setSessionToken(existingToken);
await client.logout();
```

API failures throw `TeloShareError` with an HTTP `status`. `authedRequest` refreshes an expired wallet session once and retries the original request.

## Status

Alpha. The API shape may change before `1.0`; see the repository changelog and SDK stability policy before pinning production usage.
