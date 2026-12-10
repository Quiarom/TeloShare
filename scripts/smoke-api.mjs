#!/usr/bin/env node
/**
 * Smoke test for a live TeLoShare API deployment.
 *
 * Required server environment: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * WALLET_SESSION_SECRET. Run the app first, then:
 *
 *   node scripts/smoke-api.mjs http://localhost:5173
 */
import nacl from 'tweetnacl';
import { Keypair } from '@solana/web3.js';

const baseUrl = (process.argv[2] || process.env.SMOKE_API_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const wallet = Keypair.generate();
const walletAddress = wallet.publicKey.toBase58();
const createdDropIds = [];

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  return { response, data };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  console.log(`Smoke-testing ${baseUrl} with ephemeral wallet ${walletAddress}`);

  const challenge = await request('/api/auth/challenge', {
    method: 'POST',
    body: { walletAddress },
  });
  assert(challenge.response.status === 201, `challenge failed (${challenge.response.status}): ${JSON.stringify(challenge.data)}`);

  const signature = nacl.sign.detached(new TextEncoder().encode(challenge.data.message), wallet.secretKey);
  const verified = await request('/api/auth/verify', {
    method: 'POST',
    body: {
      walletAddress,
      nonce: challenge.data.nonce,
      signature: Buffer.from(signature).toString('base64'),
    },
  });
  assert(verified.response.status === 200, `verify failed (${verified.response.status}): ${JSON.stringify(verified.data)}`);
  const token = verified.data.token;
  assert(token, 'verify did not return a session token');

  const content = `TeloShare smoke test ${new Date().toISOString()}`;
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(content));
  const contentHash = Array.from(new Uint8Array(hashBuffer)).map((byte) => byte.toString(16).padStart(2, '0')).join('');

  const created = await request('/api/drops', {
    method: 'POST',
    token,
    body: {
      title: 'Smoke test drop',
      content_type: 'text',
      access_mode: 'public',
      content_hash: contentHash,
      text_content: content,
      expires_at: null,
    },
  });
  assert(created.response.status === 201, `create failed (${created.response.status}): ${JSON.stringify(created.data)}`);
  const createdDropId = created.data.drop.id;
  createdDropIds.push(createdDropId);
  assert(createdDropId, 'create did not return a drop id');

  const publicRead = await request(`/api/drops/${createdDropId}`);
  assert(publicRead.response.status === 200, `public read failed (${publicRead.response.status})`);
  assert(publicRead.data.drop.text_content === content, 'public read returned different content');

  const mine = await request('/api/drops/mine', { token });
  assert(mine.response.status === 200, `mine failed (${mine.response.status})`);
  assert(mine.data.drops.some((drop) => drop.id === createdDropId), 'created drop missing from mine');

  const fileContent = `smoke file ${Date.now()}`;
  const fileHashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(fileContent));
  const fileHash = Array.from(new Uint8Array(fileHashBuffer)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const fileCreated = await request('/api/drops', {
    method: 'POST',
    token,
    body: {
      title: 'Smoke file drop',
      content_type: 'file',
      access_mode: 'wallet',
      recipient_wallet: walletAddress,
      content_hash: fileHash,
      file_name: 'smoke.txt',
      file_size: fileContent.length,
      expires_at: null,
    },
  });
  assert(fileCreated.response.status === 201, `file create failed (${fileCreated.response.status}): ${JSON.stringify(fileCreated.data)}`);
  const fileDropId = fileCreated.data.drop.id;
  createdDropIds.push(fileDropId);
  assert(fileCreated.data.upload?.signedUrl, 'file create did not return signed upload URL');

  const formData = new FormData();
  formData.append('cacheControl', '3600');
  formData.append('', new Blob([fileContent], { type: 'text/plain' }), 'smoke.txt');
  const uploadResponse = await fetch(fileCreated.data.upload.signedUrl, { method: 'PUT', body: formData });
  assert(uploadResponse.ok, `file upload failed (${uploadResponse.status})`);

  const unauthenticatedGatedRead = await request(`/api/drops/${fileDropId}`);
  assert(unauthenticatedGatedRead.response.status === 404, `wallet-gated unauthenticated read should be 404, got ${unauthenticatedGatedRead.response.status}`);

  const gatedRead = await request(`/api/drops/${fileDropId}`, { token });
  assert(gatedRead.response.status === 200, `wallet-gated read failed (${gatedRead.response.status})`);
  assert(gatedRead.data.fileUrl, 'wallet-gated file read did not return fileUrl');
  const downloadResponse = await fetch(gatedRead.data.fileUrl);
  assert(downloadResponse.ok, `signed file download failed (${downloadResponse.status})`);
  assert((await downloadResponse.text()) === fileContent, 'downloaded file content mismatch');

  for (const id of [...createdDropIds]) {
    const deleted = await request(`/api/drops/${id}`, { method: 'DELETE', token });
    assert(deleted.response.status === 200, `delete failed for ${id} (${deleted.response.status}): ${JSON.stringify(deleted.data)}`);
    createdDropIds.splice(createdDropIds.indexOf(id), 1);
  }

  const logout = await request('/api/auth/logout', { method: 'POST', token });
  assert(logout.response.status === 200, `logout failed (${logout.response.status}): ${JSON.stringify(logout.data)}`);
  const revokedRead = await request('/api/drops/mine', { token });
  assert(revokedRead.response.status === 401, `revoked session should return 401, got ${revokedRead.response.status}`);

  console.log('Smoke test passed: auth, session revocation, text share, wallet-gated file upload/download, access denial, sender list and delete.');
} catch (error) {
  console.error(`Smoke test failed: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
} finally {
  if (createdDropIds.length) {
    console.error(`Cleanup incomplete: drops may still exist: ${createdDropIds.join(', ')}`);
  }
}
