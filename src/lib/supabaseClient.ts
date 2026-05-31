import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Returns a supabase client with the wallet address injected as a global
 * request header so RLS policies can read it via
 *   current_setting('request.headers')::json->>'x-wallet-address'
 *
 * Creates a lightweight client instance per call — no persistent connection
 * overhead, just a new fetch wrapper. Falls back to the shared client when
 * no wallet address is provided.
 */
export function getWalletClient(walletAddress?: string) {
  if (!walletAddress) return supabase;
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { 'x-wallet-address': walletAddress } },
  });
}

/**
 * Database types for the `drops` table.
 * Kept in sync with the migration manually for the MVP.
 */
export interface Drop {
  id: string;
  title: string;
  description: string | null;
  content_type: 'text' | 'image' | 'file';
  access_mode: 'public' | 'wallet' | 'email';
  sender_wallet: string;
  recipient_wallet: string | null;
  recipient_email: string | null;
  content_hash: string;
  text_content: string | null;
  storage_path: string | null;
  file_name: string | null;
  file_size: number | null;
  status: 'active' | 'opened' | 'expired';
  expires_at: string | null;
  solana_tx: string | null;
  ai_summary: string | null;
  ai_category: string | null;
  created_at: string;
  opened_at: string | null;
}
