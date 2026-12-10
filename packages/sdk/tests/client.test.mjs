import test from 'node:test';
import assert from 'node:assert/strict';
import { TeloShareClient } from '../dist/index.js';

const walletAddress = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';
const wallet = {
  publicKey: { toBase58: () => walletAddress },
  signMessage: async () => new Uint8Array([1, 2, 3]),
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function authHarness() {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const path = new URL(String(url)).pathname;
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  return { calls, fetchImpl };
}

test('authenticate signs the challenge and stores the session token', async () => {
  const { calls, fetchImpl } = authHarness();
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  const token = await client.authenticate();

  assert.equal(token, 'session-token');
  assert.equal(client.getSessionToken(), 'session-token');
  assert.equal(calls.length, 2);
  const verifyBody = JSON.parse(calls[1].init.body);
  assert.equal(verifyBody.walletAddress, walletAddress);
  assert.equal(verifyBody.nonce, 'nonce-1');
  assert.equal(typeof verifyBody.signature, 'string');
});

test('getShare uses a supplied session token before anonymous fallback', async () => {
  const calls = [];
  const client = new TeloShareClient({
    baseUrl: 'https://share.test',
    fetch: async (url, init = {}) => {
      calls.push({ url: String(url), init });
      return json({ drop: { id: 'drop-1' }, fileUrl: 'https://files.test/x' });
    },
  });
  client.setSessionToken('supplied-token');

  const result = await client.getShare('drop-1');

  assert.equal(result.drop.id, 'drop-1');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.headers.authorization, 'Bearer supplied-token');
});

test('createFileShare deletes metadata when the signed upload fails', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const textUrl = String(url);
    const path = new URL(textUrl).pathname;
    calls.push({ url: textUrl, init });
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    if (path === '/api/drops' && init.method === 'POST') {
      return json({ drop: { id: 'drop-1' }, upload: { signedUrl: 'https://storage.test/upload' } }, 201);
    }
    if (textUrl === 'https://storage.test/upload') return new Response('storage unavailable', { status: 500 });
    if (path === '/api/drops/drop-1' && init.method === 'DELETE') return json({ deleted: true });
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  await assert.rejects(
    client.createFileShare({ title: 'file', fileName: 'a.txt', file: new Blob(['x']) }),
    /Upload failed with status 500/,
  );

  assert.ok(calls.some(({ url, init }) => url.includes('/api/drops/drop-1') && init.method === 'DELETE'));
});

test('expired sessions are refreshed once and the request is retried', async () => {
  const calls = [];
  let listAttempts = 0;
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    calls.push({ url: String(url), init });
    if (path === '/api/auth/challenge') return json({ nonce: `nonce-${calls.length}`, message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: `token-${calls.length}` });
    if (path === '/api/drops/mine') {
      listAttempts += 1;
      if (listAttempts === 1) return json({ error: 'Wallet authentication required' }, 401);
      return json({ drops: [{ id: 'drop-1' }] });
    }
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });
  client.setSessionToken('expired-token');

  const drops = await client.listCreated();

  assert.equal(drops[0].id, 'drop-1');
  assert.equal(listAttempts, 2);
  assert.equal(calls.filter(({ url }) => url.includes('/api/auth/verify')).length, 1);
});

test('logout revokes and clears the session token', async () => {
  const calls = [];
  const client = new TeloShareClient({
    baseUrl: 'https://example.com',
    fetch: async (url, options) => {
      calls.push([String(url), options]);
      return json({ revoked: true });
    },
  });
  client.setSessionToken('session-token');
  await client.logout();
  assert.equal(client.getSessionToken(), null);
  assert.equal(calls[0][0], 'https://example.com/api/auth/logout');
  assert.equal(calls[0][1].headers.authorization, 'Bearer session-token');
});
