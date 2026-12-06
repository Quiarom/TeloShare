import { getDropStore } from './backends';
import type { SecurityEventType } from './backends/types';

export type { SecurityEventType };

export async function logSecurityEvent(params: {
  eventType: SecurityEventType;
  walletAddress?: string | null;
  dropId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await getDropStore().logSecurityEvent(params);
}
