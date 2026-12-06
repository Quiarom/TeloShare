export type DropContentType = 'text' | 'image' | 'file';
export type DropAccessMode = 'public' | 'wallet' | 'email';
export type DropStatus = 'active' | 'opened' | 'expired';

export interface Drop {
  id: string;
  title: string;
  description: string | null;
  content_type: DropContentType;
  access_mode: DropAccessMode;
  sender_wallet: string;
  recipient_wallet: string | null;
  recipient_email: string | null;
  content_hash: string;
  text_content: string | null;
  storage_path: string | null;
  file_name: string | null;
  file_size: number | null;
  status: DropStatus;
  expires_at: string | null;
  solana_tx: string | null;
  ai_summary: string | null;
  ai_category: string | null;
  created_at: string;
  opened_at: string | null;
}

export interface CreateDropRequest {
  title: string;
  description?: string | null;
  content_type: DropContentType;
  access_mode: DropAccessMode;
  recipient_wallet?: string | null;
  recipient_email?: string | null;
  content_hash: string;
  text_content?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  expires_at?: string | null;
}

export interface SignedUploadTarget {
  path: string;
  token: string;
  signedUrl: string;
}

export interface CreateDropResponse {
  drop: Drop;
  upload?: SignedUploadTarget;
}

export interface DropResponse {
  drop: Drop;
  fileUrl?: string;
}

export interface DropsResponse {
  drops: Drop[];
}

export interface AuthChallengeResponse {
  nonce: string;
  message: string;
  expiresAt: string;
}

export interface AuthVerifyResponse {
  token: string;
  expiresAt: string;
}
