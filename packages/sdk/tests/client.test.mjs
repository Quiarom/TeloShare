import test from 'node:test';
import assert from 'node:assert/strict';
import { TeloShareClient, decryptBlobFromLink, decryptTextFromLink } from '../dist/index.js';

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

test('createTextShare encrypts content and returns a fragment share URL', async () => {
  let createBody;
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    if (path === '/api/drops' && init.method === 'POST') {
      createBody = JSON.parse(init.body);
      return json({ drop: { id: 'drop-encrypted' } }, 201);
    }
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  const result = await client.createTextShare({ title: 'secret', text: 'plaintext secret' });

  assert.notEqual(createBody.text_content, 'plaintext secret');
  assert.ok(createBody.text_content.startsWith('TSE1.'));
  assert.ok(!createBody.text_content.includes('plaintext secret'));
  assert.ok(result.shareUrl.includes('/drop/drop-encrypted#k='));
  assert.equal(await decryptTextFromLink(createBody.text_content, result.encryptionKey), 'plaintext secret');
});

test('createFileShare encrypts uploaded bytes by default', async () => {
  let uploadedFile;
  const fetchImpl = async (url, init = {}) => {
    const textUrl = String(url);
    const path = new URL(textUrl).pathname;
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    if (path === '/api/drops' && init.method === 'POST') {
      return json({ drop: { id: 'drop-file' }, upload: { signedUrl: 'https://storage.test/upload' } }, 201);
    }
    if (textUrl === 'https://storage.test/upload') {
      uploadedFile = init.body.get('');
      return json({});
    }
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  const result = await client.createFileShare({ title: 'file', fileName: 'a.txt', file: new Blob(['file secret'], { type: 'text/plain' }) });

  const magic = new TextDecoder().decode((await uploadedFile.slice(0, 4).arrayBuffer()));
  assert.equal(magic, 'TSE1');
  assert.equal(uploadedFile.type, 'application/octet-stream');
  assert.notEqual(await uploadedFile.text(), 'file secret');
  const decrypted = await decryptBlobFromLink(uploadedFile, result.encryptionKey);
  assert.equal(await decrypted.text(), 'file secret');
});

test('createTextShare can opt out of encryption explicitly', async () => {
  let createBody;
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    if (path === '/api/drops' && init.method === 'POST') {
      createBody = JSON.parse(init.body);
      return json({ drop: { id: 'drop-plain' } }, 201);
    }
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  const result = await client.createTextShare({ title: 'plain', text: 'plaintext', encrypt: false });

  assert.equal(createBody.text_content, 'plaintext');
  assert.equal(result.encryptionKey, undefined);
  assert.ok(!result.shareUrl.includes('#k='));
});

test('decryptBlobFromLink rejects plaintext substitution', async () => {
  await assert.rejects(
    decryptBlobFromLink(new Blob(['plaintext replacement']), 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'),
    /Invalid encrypted file envelope/,
  );
});

test('maximum-length multilingual text fits the encrypted API envelope limit', async () => {
  let createBody;
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    if (path === '/api/auth/challenge') return json({ nonce: 'nonce-1', message: 'sign me' });
    if (path === '/api/auth/verify') return json({ token: 'session-token' });
    if (path === '/api/drops' && init.method === 'POST') {
      createBody = JSON.parse(init.body);
      return json({ drop: { id: 'drop-unicode' } }, 201);
    }
    throw new Error(`unexpected request ${init.method ?? 'GET'} ${path}`);
  };
  const client = new TeloShareClient({ baseUrl: 'https://share.test', wallet, fetch: fetchImpl });

  await client.createTextShare({ title: 'unicode', text: '€'.repeat(100_000) });

  assert.ok(createBody.text_content.length <= 400_044);
});
