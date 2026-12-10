# @teloshare/sdk

Alpha TypeScript client for TeLoShare wallet-aware verifiable delivery APIs.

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

Status: alpha. The API shape may change before `1.0`.

## Encryption

`createTextShare` and `createFileShare` encrypt content with AES-GCM by default before sending it to the API. The decryption key is returned as `encryptionKey` and embedded in the `shareUrl` fragment (`#k=`); it is never sent as an HTTP request parameter. Pass `encrypt: false` only when you intentionally need legacy plaintext behavior.

Use `decryptTextFromLink` or `decryptBlobFromLink` with `encryptionKey` to decrypt SDK-created content. Metadata such as title, filename, file size, wallets, timestamps, and plaintext content hash remains visible to the service.
