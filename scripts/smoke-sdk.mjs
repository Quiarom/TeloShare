#!/usr/bin/env node
/**
 * Live smoke test for packages/sdk against a running TeLoShare API.
 * Build the SDK first: pnpm --filter @teloshare/sdk build
 */
import { TeloShareClient, decryptBlobFromLink } from '../packages/sdk/dist/index.js';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';

const baseUrl = (process.argv[2] || process.env.SMOKE_API_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const keypair = Keypair.generate();
const wallet = {
  publicKey: keypair.publicKey,
  signMessage: async (message) => nacl.sign.detached(message, keypair.secretKey),
};
const client = new TeloShareClient({ baseUrl, wallet });
const ids = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const text = await client.createTextShare({ title: 'sdk smoke', text: `sdk text ${Date.now()}` });
  ids.push(text.drop.id);

  const fileContent = `sdk file ${Date.now()}`;
  const file = await client.createFileShare({
    title: 'sdk file',
    fileName: 'sdk.txt',
    file: new Blob([fileContent], { type: 'text/plain' }),
    accessMode: 'wallet',
    recipientWallet: keypair.publicKey.toBase58(),
  });
  ids.push(file.drop.id);

  const fetched = await client.getShare(file.drop.id);
  assert(fetched.fileUrl, 'missing signed file URL');
  const download = await fetch(fetched.fileUrl);
  assert(download.ok, `download failed ${download.status}`);
  const encrypted = await download.blob();
  const decrypted = await decryptBlobFromLink(encrypted, file.encryptionKey);
  assert((await decrypted.text()) === fileContent, 'file content mismatch');

  const created = await client.listCreated();
  assert(created.some((drop) => drop.id === file.drop.id), 'file missing from created list');

  for (const id of ids.splice(0)) await client.deleteShare(id);
  console.log('SDK smoke test passed');
} catch (error) {
  console.error(`SDK smoke test failed: ${error instanceof Error ? error.message : error}`);
  if (ids.length) console.error(`Cleanup incomplete: ${ids.join(', ')}`);
  process.exit(1);
}
