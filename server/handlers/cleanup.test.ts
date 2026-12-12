import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleCleanupExpired } from './cleanup';
import { getDropStore } from '../backends';

test('cleanup endpoint requires a configured bearer secret and deletes expired metadata', async () => {
  const root = await mkdtemp(join(tmpdir(), 'teloshare-cleanup-handler-'));
  process.env.DROP_STORE_BACKEND = 'sqlite';
  process.env.OBJECT_STORE_BACKEND = 'filesystem';
  process.env.SQLITE_DATABASE_PATH = ':memory:';
  process.env.FILE_STORAGE_ROOT = root;
  process.env.WALLET_SESSION_SECRET = 'test-secret-with-at-least-32-characters';
  delete process.env.CRON_SECRET;
  delete process.env.CLEANUP_CRON_SECRET;

  const disabled = await handleCleanupExpired(new Request('https://share.test/api/cron/cleanup', { method: 'POST' }));
  assert.equal(disabled.status, 404);

  const secret = 'cron-secret-with-at-least-32-characters';
  process.env.CLEANUP_CRON_SECRET = secret;
  const missingAuth = await handleCleanupExpired(new Request('https://share.test/api/cron/cleanup', { method: 'POST' }));
  assert.equal(missingAuth.status, 401);
  const wrongAuth = await handleCleanupExpired(new Request('https://share.test/api/cron/cleanup', {
    method: 'POST',
    headers: { authorization: 'Bearer wrong-secret-with-at-least-32-chars' },
  }));
  assert.equal(wrongAuth.status, 401);

  const store = getDropStore();
  const expired = await store.createDrop({
    title: 'Expired text',
    description: null,
    content_type: 'text',
    access_mode: 'public',
    sender_wallet: 'sender-wallet',
    recipient_wallet: null,
    recipient_email: null,
    content_hash: 'a'.repeat(64),
    text_content: 'TSE1.test.test',
    storage_path: null,
    file_name: null,
    file_size: null,
    status: 'active',
    expires_at: new Date(Date.now() - 1_000).toISOString(),
  });

  const authorized = await handleCleanupExpired(new Request('https://share.test/api/cron/cleanup', {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  }));
  assert.equal(authorized.status, 200);
  assert.deepEqual(await authorized.json(), { scanned: 1, deleted: 1, errors: 0, deferred: 0 });
  assert.equal(await store.getDrop(expired.id), null);
  await rm(root, { recursive: true, force: true });
});
