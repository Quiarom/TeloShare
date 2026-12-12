import { createClient } from '@supabase/supabase-js';
import type { Drop } from '../../shared/dropTypes';
import type { DropStore, ObjectStore, UploadTarget, WalletChallenge } from './types';

export const SUPABASE_STORAGE_BUCKET = 'drops';

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl) throw new Error('SUPABASE_URL is not configured');
  if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function toPublicSupabaseUrl(signedUrl: string): string {
  const publicSupabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const internalSupabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  if (!publicSupabaseUrl || !internalSupabaseUrl) return signedUrl;
  try {
    const url = new URL(signedUrl);
    const internal = new URL(internalSupabaseUrl);
    if (url.host !== internal.host) return signedUrl;
    const external = new URL(publicSupabaseUrl);
    url.protocol = external.protocol;
    url.hostname = external.hostname;
    url.port = external.port;
    return url.toString();
  } catch {
    return signedUrl;
  }
}

export class SupabaseDropStore implements DropStore {
  private client() { return getSupabaseAdmin(); }

  async createDrop(drop: Parameters<DropStore['createDrop']>[0]): Promise<Drop> {
    const { data, error } = await this.client().from('drops').insert(drop).select('*').single();
    if (error) throw new Error(error.message);
    return data as Drop;
  }

  async getDrop(id: string): Promise<Drop | null> {
    const { data, error } = await this.client().from('drops').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Drop | null) ?? null;
  }

  async updateDrop(id: string, patch: Partial<Drop>): Promise<Drop> {
    const { data, error } = await this.client().from('drops').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as Drop;
  }

  async deleteDrop(id: string): Promise<void> {
    const { error } = await this.client().from('drops').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  async listDrops(column: 'sender_wallet' | 'recipient_wallet', walletAddress: string): Promise<Drop[]> {
    const { data, error } = await this.client().from('drops').select('*').eq(column, walletAddress).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as Drop[]) ?? [];
  }

  async listExpiredDrops(beforeIso: string, limit: number, contentTypes?: Drop['content_type'][]): Promise<Drop[]> {
    let query = this.client()
      .from('drops')
      .select('*')
      .not('expires_at', 'is', null)
      .lte('expires_at', beforeIso);
    if (contentTypes?.length) query = query.in('content_type', contentTypes);
    const { data, error } = await query
      .order('expires_at', { ascending: true })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as Drop[]) ?? [];
  }

  async deleteExpiredChallenges(beforeIso: string): Promise<void> {
    await this.client().from('wallet_challenges').delete().lt('expires_at', beforeIso);
  }

  async countChallenges(ipHash: string, sinceIso: string): Promise<number> {
    const { count, error } = await this.client()
      .from('wallet_challenges')
      .select('nonce', { count: 'exact' })
      .eq('ip_hash', ipHash)
      .gte('created_at', sinceIso)
      .limit(1);
    if (error) throw new Error(error.message);
    return count ?? 0;
  }

  async createChallenge(challenge: WalletChallenge): Promise<void> {
    const { error } = await this.client().from('wallet_challenges').insert(challenge);
    if (error) throw new Error(error.message);
  }

  async getChallenge(nonce: string, walletAddress: string): Promise<WalletChallenge | null> {
    const { data, error } = await this.client()
      .from('wallet_challenges')
      .select('*')
      .eq('nonce', nonce)
      .eq('wallet_address', walletAddress)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as WalletChallenge | null) ?? null;
  }

  async consumeChallenge(nonce: string): Promise<boolean> {
    const { data, error } = await this.client()
      .from('wallet_challenges')
      .update({ consumed_at: new Date().toISOString() })
      .eq('nonce', nonce)
      .is('consumed_at', null)
      .select('nonce')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async revokeSession(jti: string, walletAddress: string, expiresAt: string): Promise<void> {
    await this.client().from('revoked_sessions').delete().lt('expires_at', new Date().toISOString());
    const { error } = await this.client().from('revoked_sessions').upsert({ jti, wallet_address: walletAddress, expires_at: expiresAt }, { onConflict: 'jti', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }

  async isSessionRevoked(jti: string): Promise<boolean> {
    const { data, error } = await this.client().from('revoked_sessions').select('jti').eq('jti', jti).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async logSecurityEvent(params: Parameters<DropStore['logSecurityEvent']>[0]): Promise<void> {
    try {
      await this.client().from('security_events').insert({
        event_type: params.eventType,
        wallet_address: params.walletAddress ?? null,
        drop_id: params.dropId ?? null,
        metadata: params.metadata ?? {},
      });
    } catch (error) {
      console.error('security event insert failed', error);
    }
  }
}

export class SupabaseObjectStore implements ObjectStore {
  readonly uploadUrlTtlSeconds = 2 * 60 * 60;

  async createUploadTarget(path: string): Promise<UploadTarget> {
    const { data, error } = await getSupabaseAdmin().storage.from(SUPABASE_STORAGE_BUCKET).createSignedUploadUrl(path);
    if (error || !data?.token || !data.signedUrl) throw new Error(error?.message ?? 'Failed to create signed upload URL');
    return { path, token: data.token, signedUrl: toPublicSupabaseUrl(data.signedUrl) };
  }

  async createDownloadUrl(path: string, expiresInSeconds: number): Promise<string | null> {
    const { data, error } = await getSupabaseAdmin().storage.from(SUPABASE_STORAGE_BUCKET).createSignedUrl(path, expiresInSeconds);
    return !error && data?.signedUrl ? toPublicSupabaseUrl(data.signedUrl) : null;
  }

  async deleteObject(path: string): Promise<void> {
    const { error } = await getSupabaseAdmin().storage.from(SUPABASE_STORAGE_BUCKET).remove([path]);
    if (error) throw new Error(error.message);
  }
}
