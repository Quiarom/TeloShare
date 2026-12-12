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
    uploadUrlTtlSeconds: 0,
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

test('file cleanup waits for the signed upload lifetime before deleting', async () => {
  const store = new SqliteDropStore(':memory:');
  const expired = await store.createDrop(dropInput({ expires_at: new Date(Date.now() - 1_000).toISOString() }));

  const result = await cleanupExpiredDrops(10, store, objectStore({ uploadUrlTtlSeconds: 900 }));

  assert.deepEqual(result, { scanned: 0, deleted: 0, errors: 0 });
  assert.ok(await store.getDrop(expired.id));
});

test('sqlite expiry scans preserve millisecond precision and legacy date formats', async () => {
  const store = new SqliteDropStore(':memory:');
  const precise = await store.createDrop(dropInput({ expires_at: '2024-01-01T00:00:00.900Z' }));
  assert.equal((await store.listExpiredDrops('2024-01-01T00:00:00.100Z', 10)).length, 0);
  assert.deepEqual((await store.listExpiredDrops('2024-01-01T00:00:00.900Z', 10)).map((drop) => drop.id), [precise.id]);

  const legacy = await store.createDrop(dropInput({ expires_at: 'Mon, 01 Jan 2024 00:00:00 GMT' }));
  assert.ok((await store.listExpiredDrops('2024-01-02T00:00:00.000Z', 10)).some((drop) => drop.id === legacy.id));
});

test('expired text cleanup is not blocked by files still in upload grace', async () => {
  const store = new SqliteDropStore(':memory:');
  const recentlyExpired = new Date(Date.now() - 1_000).toISOString();
  const fileDrops = [];
  for (let index = 0; index < 25; index += 1) {
    fileDrops.push(await store.createDrop(dropInput({ content_type: 'file', storage_path: `file-${index}`, expires_at: recentlyExpired })));
  }
  const textDrop = await store.createDrop(dropInput({ content_type: 'text', storage_path: null, expires_at: recentlyExpired }));

  const result = await cleanupExpiredDrops(50, store, objectStore({ uploadUrlTtlSeconds: 900 }));

  assert.deepEqual(result, { scanned: 1, deleted: 1, errors: 0 });
  assert.equal(await store.getDrop(textDrop.id), null);
  for (const fileDrop of fileDrops) assert.ok(await store.getDrop(fileDrop.id));
});
