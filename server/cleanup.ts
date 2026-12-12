import { getDropStore, getObjectStore } from './backends';
import type { DropStore, ObjectStore } from './backends/types';

export interface ExpiredDropCleanupResult {
  scanned: number;
  deleted: number;
  errors: number;
  deferred: number;
}

const DEFAULT_BATCH_SIZE = 50;
const DEFAULT_INTERVAL_MS = 15 * 60 * 1000;
let cleanupStarted = false;

export async function cleanupExpiredDrops(
  limit = DEFAULT_BATCH_SIZE,
  store: DropStore = getDropStore(),
  objectStore: ObjectStore = getObjectStore(),
): Promise<ExpiredDropCleanupResult> {
  const now = Date.now();
  const expired = await store.listExpiredDrops(new Date(now).toISOString(), limit);
  const uploadGraceMs = objectStore.uploadUrlTtlSeconds * 1000;
  const eligible = expired.filter((drop) => {
    if (drop.content_type === 'text' || !drop.expires_at) return true;
    return Date.parse(drop.expires_at) + uploadGraceMs <= now;
  });
  let deleted = 0;
  let errors = 0;

  for (const drop of eligible) {
    try {
      if (drop.storage_path) await objectStore.deleteObject(drop.storage_path);
      await store.deleteDrop(drop.id);
      deleted += 1;
      await store.logSecurityEvent({
        eventType: 'share_expired',
        walletAddress: drop.sender_wallet,
        dropId: drop.id,
        metadata: { contentType: drop.content_type, expiredAt: drop.expires_at },
      });
    } catch (error) {
      errors += 1;
      console.error('expired drop cleanup failed', { dropId: drop.id, error });
    }
  }

  return { scanned: expired.length, deleted, errors, deferred: expired.length - eligible.length };
}

export function startExpiredDropCleanup(): void {
  if (cleanupStarted) return;
  const configured = Number(process.env.EXPIRED_CLEANUP_INTERVAL_MS ?? DEFAULT_INTERVAL_MS);
  if (!Number.isFinite(configured) || configured <= 0) return;
  cleanupStarted = true;

  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await cleanupExpiredDrops();
      if (result.deleted || result.errors) console.info('expired drop cleanup finished', result);
    } catch (error) {
      console.error('expired drop cleanup scan failed', error);
    } finally {
      running = false;
    }
  };

  void run();
  const timer = setInterval(() => void run(), configured);
  timer.unref();
}
