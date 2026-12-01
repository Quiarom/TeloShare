import { createClient } from '@supabase/supabase-js';

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) throw new Error('SUPABASE_URL is not configured');
  if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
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

export type SecurityEventType =
  | 'auth_challenge_created'
  | 'auth_success'
  | 'auth_fail'
  | 'share_created'
  | 'share_deleted'
  | 'share_opened'
  | 'share_read'
  | 'access_denied'
  | 'proof_updated';

export async function logSecurityEvent(params: {
  eventType: SecurityEventType;
  walletAddress?: string | null;
  dropId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await getSupabaseAdmin().from('security_events').insert({
      event_type: params.eventType,
      wallet_address: params.walletAddress ?? null,
      drop_id: params.dropId ?? null,
      metadata: params.metadata ?? {},
    });
  } catch (error) {
    console.error('security event insert failed', error);
  }
}
