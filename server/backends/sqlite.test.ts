import test from 'node:test';
import assert from 'node:assert/strict';
import { SqliteDropStore } from './sqlite';

function dropInput() {
  return {
    title: 'Test drop',
    description: null,
    content_type: 'text' as const,
    access_mode: 'public' as const,
    sender_wallet: 'sender-wallet',
    recipient_wallet: null,
    recipient_email: null,
    content_hash: 'a'.repeat(64),
    text_content: 'hello',
    storage_path: null,
    file_name: null,
    file_size: null,
    status: 'active' as const,
    expires_at: null,
  };
}

test('sqlite drop store persists drops, challenges and security events', async () => {
  const store = new SqliteDropStore(':memory:');
  const created = await store.createDrop(dropInput());
  assert.ok(created.id);
  assert.equal(created.created_at.length > 0, true);
  assert.equal(created.ai_summary, null);

  assert.equal((await store.getDrop(created.id))?.title, 'Test drop');
  const updated = await store.updateDrop(created.id, { status: 'opened', opened_at: new Date().toISOString() });
  assert.equal(updated.status, 'opened');

  assert.equal((await store.listDrops('sender_wallet', 'sender-wallet')).length, 1);
  assert.equal((await store.listDrops('recipient_wallet', 'sender-wallet')).length, 0);

  const challenge = {
    nonce: 'nonce-1',
    wallet_address: 'sender-wallet',
    challenge: 'message',
    ip_hash: 'ip-hash',
    expires_at: new Date(Date.now() + 60_000).toISOString(),
  };
  await store.createChallenge(challenge);
  assert.equal(await store.countChallenges('ip-hash', new Date(Date.now() - 60_000).toISOString()), 1);
  assert.equal((await store.getChallenge('nonce-1', 'sender-wallet'))?.challenge, 'message');
  assert.equal(await store.consumeChallenge('nonce-1'), true);
  assert.equal(await store.consumeChallenge('nonce-1'), false);

  await store.logSecurityEvent({ eventType: 'share_created', walletAddress: 'sender-wallet', dropId: created.id });
  await store.deleteDrop(created.id);
  assert.equal(await store.getDrop(created.id), null);
});
