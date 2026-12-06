# @teloshare/sdk

Alpha TypeScript client for TeLoShare wallet-aware verifiable delivery APIs.

```ts
import { TeloShareClient } from '@teloshare/sdk';

const client = new TeloShareClient({
  baseUrl: 'https://your-deployment.example',
  wallet, // object with publicKey and signMessage
});

const { drop } = await client.createTextShare({
  title: 'Delivery note',
  text: 'Final deliverable v1',
  accessMode: 'wallet',
  recipientWallet: '7xKX...',
});

console.log(drop.id);
```

Status: alpha. The API shape may change before `1.0`.
