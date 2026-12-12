import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanupExpiredDrops } from './cleanup';
import { SqliteDropStore } from './backends/sqlite';
import type { ObjectStore } from './backends/types';

function dropInput(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Test drop',
    description: null,
    content_type: 'file' as const,
    access_mode: 'public' as const,
    sender_wallet: 'sender-wallet',
    recipient_wallet: null,
    recipient_email: null,
    content_hash: 'a'.repeat(64),
    text_content: null,
    storage_path: 'sender-wallet/drop/file.txt',
    file_name: 'file.txt',
    file_size: 12,
    status: 'active' as const,
    expires_at: null,
    ...overrides,
  };
}

function objectStore(overrides: Partial<ObjectStore> = {}): ObjectStore {
  return {
    createUploadTarget: async () => ({ path: '', signedUrl: '' }),
    createDownloadUrl: async () => null,
    deleteObject: async () => undefined,
    ...overrides,
  };
}

test('expired cleanup deletes objects and metadata only for expired drops', async () => {
  const store = new SqliteDropStore(':memory:');
  const expired = await store.createDrop(dropInput({ expires_at: new Date(Date.now() - 1_000).toISOString() }));
  const future = await store.createDrop(dropInput({ expires_at: new Date(Date.now() + 60_000).toISOString() }));
  const permanent = await store.createDrop(dropInput());
  const deletedPaths: string[] = [];

  const result = await cleanupExpiredDrops(10, store, objectStore({
    deleteObject: async (path) => { deletedPaths.push(path); },
  }));

  assert.deepEqual(result, { scanned: 1, deleted: 1, errors: 0 });
  assert.deepEqual(deletedPaths, [expired.storage_path]);
  assert.equal(await store.getDrop(expired.id), null);
  assert.ok(await store.getDrop(future.id));
  assert.ok(await store.getDrop(permanent.id));
});

test('expired cleanup preserves metadata when object deletion fails', async () => {
  const store = new SqliteDropStore(':memory:');
  const expired = await store.createDrop(dropInput({ expires_at: new Date(Date.now() - 1_000).toISOString() }));

  const result = await cleanupExpiredDrops(10, store, objectStore({
    deleteObject: async () => { throw new Error('storage unavailable'); },
  }));

  assert.deepEqual(result, { scanned: 1, deleted: 0, errors: 1 });
  assert.ok(await store.getDrop(expired.id));
});
