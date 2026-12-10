import {
  createLinkEncryptionKey,
  encryptBlobForLink,
  encryptTextForLink,
} from './encryption.js';

export {
  decryptBlobFromLink,
  decryptTextFromLink,
  importLinkEncryptionKey,
  isEncryptedBlob,
  isEncryptedText,
} from './encryption.js';

export type DropContentType = 'text' | 'image' | 'file';
export type DropAccessMode = 'public' | 'wallet';
export type DropStatus = 'active' | 'opened' | 'expired';

export interface Drop {
  id: string;
  title: string;
  description: string | null;
  content_type: DropContentType;
  access_mode: DropAccessMode | 'email';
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

export interface WalletSigner {
  publicKey: { toBase58(): string } | null;
  signMessage?: (message: Uint8Array) => Promise<Uint8Array>;
}

export interface TeloShareClientOptions {
  baseUrl: string;
  wallet?: WalletSigner;
  fetch?: typeof fetch;
}

export interface CreateTextShareInput {
  title: string;
  text: string;
  accessMode?: DropAccessMode;
  recipientWallet?: string;
  expiresAt?: string | null;
  description?: string;
  encrypt?: boolean;
}

export interface CreateFileShareInput {
  title: string;
  file: Blob;
  fileName: string;
  accessMode?: DropAccessMode;
  recipientWallet?: string;
  expiresAt?: string | null;
  description?: string;
  encrypt?: boolean;
}

export interface ShareResult {
  drop: Drop;
  fileUrl?: string;
  shareUrl?: string;
  encryptionKey?: string;
}

export class TeloShareError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'TeloShareError';
    this.status = status;
  }
}

async function sha256Hex(data: string | Blob): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(await data.arrayBuffer());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export class TeloShareClient {
  private readonly baseUrl: string;
  private readonly wallet?: WalletSigner;
  private readonly fetchImpl: typeof fetch;
  private token: string | null = null;

  constructor(options: TeloShareClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.wallet = options.wallet;
    this.fetchImpl = options.fetch ?? fetch;
  }

  setSessionToken(token: string | null): void {
    this.token = token;
  }

  getSessionToken(): string | null {
    return this.token;
  }

  async authenticate(): Promise<string> {
    if (!this.wallet?.publicKey || !this.wallet.signMessage) {
      throw new Error('A wallet with signMessage is required');
    }
    const walletAddress = this.wallet.publicKey.toBase58();
    const challenge = await this.request<{ nonce: string; message: string }>('/api/auth/challenge', {
      method: 'POST',
      body: { walletAddress },
      authenticated: false,
    });
    const signature = await this.wallet.signMessage(new TextEncoder().encode(challenge.message));
    const verified = await this.request<{ token: string }>('/api/auth/verify', {
      method: 'POST',
      body: {
        walletAddress,
        nonce: challenge.nonce,
        signature: base64Encode(signature),
      },
      authenticated: false,
    });
    this.token = verified.token;
    return verified.token;
  }

  async logout(): Promise<void> {
    if (!this.token) return;
    const token = this.token;
    try {
      await this.request('/api/auth/logout', { method: 'POST', token, authenticated: false });
    } catch (error) {
      if (!(error instanceof TeloShareError && error.status === 401)) throw error;
    }
    if (this.token === token) this.token = null;
  }

  async createTextShare(input: CreateTextShareInput): Promise<ShareResult> {
    const encryption = input.encrypt === false ? null : await createLinkEncryptionKey();
    const encryptedText = encryption ? await encryptTextForLink(input.text, encryption.key) : input.text;
    const response = await this.authedRequest<{ drop: Drop }>('/api/drops', {
      method: 'POST',
      body: {
        title: input.title,
        description: input.description,
        content_type: 'text',
        access_mode: input.accessMode ?? 'public',
        recipient_wallet: input.accessMode === 'wallet' ? input.recipientWallet : undefined,
        content_hash: await sha256Hex(input.text),
        text_content: encryptedText,
        expires_at: input.expiresAt ?? null,
      },
    });
    return {
      drop: response.drop,
      shareUrl: `${this.baseUrl}/drop/${response.drop.id}${encryption ? `#k=${encryption.encoded}` : ''}`,
      encryptionKey: encryption?.encoded,
    };
  }

  async createFileShare(input: CreateFileShareInput): Promise<ShareResult> {
    const encryption = input.encrypt === false ? null : await createLinkEncryptionKey();
    const uploadBlob = encryption ? await encryptBlobForLink(input.file, encryption.key) : input.file;
    const response = await this.authedRequest<{
      drop: Drop;
      upload?: { signedUrl: string };
    }>('/api/drops', {
      method: 'POST',
      body: {
        title: input.title,
        description: input.description,
        content_type: 'file',
        access_mode: input.accessMode ?? 'public',
        recipient_wallet: input.accessMode === 'wallet' ? input.recipientWallet : undefined,
        content_hash: await sha256Hex(input.file),
        file_name: input.fileName,
        file_size: input.file.size,
        expires_at: input.expiresAt ?? null,
      },
    });
    if (!response.upload?.signedUrl) throw new Error('API did not return a signed upload URL');
    try {
      await this.uploadFile(uploadBlob, input.fileName, response.upload.signedUrl);
    } catch (error) {
      await this.deleteShare(response.drop.id).catch((rollbackError) => {
        console.error('failed to roll back incomplete share upload', rollbackError);
      });
      throw error;
    }
    return {
      drop: response.drop,
      shareUrl: `${this.baseUrl}/drop/${response.drop.id}${encryption ? `#k=${encryption.encoded}` : ''}`,
      encryptionKey: encryption?.encoded,
    };
  }

  async uploadFile(file: Blob, fileName: string, signedUrl: string): Promise<void> {
    const formData = new FormData();
    formData.append('cacheControl', '3600');
    formData.append('', file, fileName);
    const response = await this.fetchImpl(signedUrl, { method: 'PUT', body: formData });
    if (!response.ok) throw new TeloShareError(`Upload failed with status ${response.status}`, response.status);
  }

  async getShare(id: string): Promise<ShareResult> {
    if (this.token) return this.request<ShareResult>(`/api/drops/${id}`);
    try {
      return await this.request<ShareResult>(`/api/drops/${id}`, { authenticated: false });
    } catch (error) {
      if (!this.wallet?.publicKey) throw error;
      return this.authedRequest<ShareResult>(`/api/drops/${id}`);
    }
  }

  async listCreated(): Promise<Drop[]> {
    const response = await this.authedRequest<{ drops: Drop[] }>('/api/drops/mine');
    return response.drops;
  }

  async listReceived(): Promise<Drop[]> {
    const response = await this.authedRequest<{ drops: Drop[] }>('/api/drops/inbox');
    return response.drops;
  }

  async markOpened(id: string): Promise<Drop> {
    const response = await this.authedRequest<{ drop: Drop }>(`/api/drops/${id}/open`, { method: 'POST' });
    return response.drop;
  }

  async deleteShare(id: string): Promise<void> {
    await this.authedRequest(`/api/drops/${id}`, { method: 'DELETE' });
  }

  private async authedRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (!this.token) await this.authenticate();
    try {
      return await this.request<T>(path, { ...options, authenticated: true });
    } catch (error) {
      if (error instanceof TeloShareError && error.status === 401) {
        this.token = null;
        await this.authenticate();
        return this.request<T>(path, { ...options, authenticated: true });
      }
      throw error;
    }
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    const authToken = options.token ?? (options.authenticated === false ? null : this.token);
    if (authToken) headers.authorization = `Bearer ${authToken}`;
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const data = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new TeloShareError(data.error ?? `API request failed with status ${response.status}`, response.status);
    return data as T;
  }
}

interface RequestOptions {
  method?: string;
  body?: Record<string, unknown>;
  authenticated?: boolean;
  token?: string | null;
}

function base64Encode(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
