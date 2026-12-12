import type { Drop } from '../../shared/dropTypes';

export type SecurityEventType =
  | 'auth_challenge_created'
  | 'auth_success'
  | 'auth_fail'
  | 'share_created'
  | 'share_deleted'
  | 'share_expired'
  | 'share_opened'
  | 'share_read'
  | 'access_denied'
  | 'proof_updated';

export interface NewDrop {
  title: string;
  description: string | null;
  content_type: Drop['content_type'];
  access_mode: Drop['access_mode'];
  sender_wallet: string;
  recipient_wallet: string | null;
  recipient_email: string | null;
  content_hash: string;
  text_content: string | null;
  storage_path: string | null;
  file_name: string | null;
  file_size: number | null;
  status: Drop['status'];
  expires_at: string | null;
}

export interface WalletChallenge {
  nonce: string;
  wallet_address: string;
  challenge: string;
  ip_hash: string | null;
  expires_at: string;
  consumed_at?: string | null;
  created_at?: string;
}

export interface DropStore {
  createDrop(drop: NewDrop): Promise<Drop>;
  getDrop(id: string): Promise<Drop | null>;
  updateDrop(id: string, patch: Partial<Drop>): Promise<Drop>;
  deleteDrop(id: string): Promise<void>;
  listDrops(column: 'sender_wallet' | 'recipient_wallet', walletAddress: string): Promise<Drop[]>;
  listExpiredDrops(beforeIso: string, limit: number, contentTypes?: Drop['content_type'][]): Promise<Drop[]>;

  deleteExpiredChallenges(beforeIso: string): Promise<void>;
  countChallenges(ipHash: string, sinceIso: string): Promise<number>;
  createChallenge(challenge: WalletChallenge): Promise<void>;
  getChallenge(nonce: string, walletAddress: string): Promise<WalletChallenge | null>;
  consumeChallenge(nonce: string): Promise<boolean>;
  revokeSession(jti: string, walletAddress: string, expiresAt: string): Promise<void>;
  isSessionRevoked(jti: string): Promise<boolean>;

  logSecurityEvent(params: {
    eventType: SecurityEventType;
    walletAddress?: string | null;
    dropId?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<void>;
}

export interface UploadTarget {
  path: string;
  token?: string;
  signedUrl: string;
}

export interface ObjectStore {
  readonly uploadUrlTtlSeconds: number;
  createUploadTarget(path: string, baseUrl?: string): Promise<UploadTarget>;
  createDownloadUrl(path: string, expiresInSeconds: number, baseUrl?: string): Promise<string | null>;
  deleteObject(path: string): Promise<void>;
}
