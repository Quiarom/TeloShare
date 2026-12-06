import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FilesystemObjectStore, handleFileDownload, handleFileUpload } from './filesystem';

test('filesystem object store uploads, downloads and deletes signed objects', async () => {
  const root = await mkdtemp(join(tmpdir(), 'teloshare-fs-'));
  process.env.FILE_STORAGE_ROOT = root;
  process.env.WALLET_SESSION_SECRET = 'test-secret-with-at-least-32-characters';
  const store = new FilesystemObjectStore();

  const upload = await store.createUploadTarget('wallet/drop/file.txt', 'https://share.test');
  assert.ok(upload.signedUrl.startsWith('https://share.test/api/files/upload/'));

  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', new Blob(['hello filesystem'], { type: 'text/plain' }), 'file.txt');
  const uploadResponse = await handleFileUpload(new Request(upload.signedUrl, { method: 'PUT', body: form }));
  assert.equal(uploadResponse.status, 201);

  const downloadUrl = await store.createDownloadUrl('wallet/drop/file.txt', 60, 'https://share.test');
  assert.ok(downloadUrl);
  const downloadResponse = await handleFileDownload(new Request(downloadUrl));
  assert.equal(downloadResponse.status, 200);
  assert.equal(await downloadResponse.text(), 'hello filesystem');

  await store.deleteObject('wallet/drop/file.txt');
  const missing = await handleFileDownload(new Request(downloadUrl));
  assert.equal(missing.status, 404);
  await rm(root, { recursive: true, force: true });
});
