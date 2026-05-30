import { supabase, type Drop } from './supabaseClient';

/**
 * Helper: get supabase client with wallet address header for RLS.
 *
 * TECH DEBT (Flag 2): This passes the wallet address via a custom header
 * that RLS reads via current_setting('request.headers'). For the MVP demo
 * this is client-side only — a real attacker could spoof it. The correct
 * approach is Ed25519 signature verification via an Edge Function that
 * issues a Supabase JWT with the wallet address. Acceptable for demo.
 */
function getHeaders(walletAddress?: string) {
  if (!walletAddress) return {};
  return { 'x-wallet-address': walletAddress };
}

// ── Storage helpers ──

const STORAGE_BUCKET = 'drops';

/**
 * Upload a file to Supabase Storage.
 * Path: {senderWallet}/{dropId}/{fileName}
 * Returns the storage path on success.
 */
export async function uploadDropFile(
  file: File,
  senderWallet: string,
  dropId: string
): Promise<string> {
  const storagePath = `${senderWallet}/${dropId}/${file.name}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw new Error(`Upload failed: ${error.message}`);
  return storagePath;
}

/**
 * Get a signed URL for a file in Supabase Storage.
 * Valid for 1 hour by default.
 */
export async function getDropFileUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to get file URL: ${error?.message || 'Unknown error'}`);
  }
  return data.signedUrl;
}

/**
 * Update the storage_path on a drop record after upload completes.
 */
export async function updateDropStoragePath(
  dropId: string,
  storagePath: string,
  senderWallet: string
): Promise<void> {
  const { error } = await supabase
    .from('drops')
    .update({ storage_path: storagePath })
    .eq('id', dropId)
    .headers(getHeaders(senderWallet));

  if (error) throw new Error(`Failed to update storage path: ${error.message}`);
}

/** Insert a new drop into Supabase. */
export async function createDrop(params: {
  title: string;
  description?: string;
  content_type: Drop['content_type'];
  access_mode: Drop['access_mode'];
  sender_wallet: string;
  recipient_wallet?: string;
  recipient_email?: string;
  content_hash: string;
  text_content?: string;
  storage_path?: string;
  file_name?: string;
  file_size?: number;
  expires_at?: string | null;
}): Promise<Drop> {
  const { data, error } = await supabase
    .from('drops')
    .insert({
      title: params.title,
      description: params.description || null,
      content_type: params.content_type,
      access_mode: params.access_mode,
      sender_wallet: params.sender_wallet,
      recipient_wallet: params.recipient_wallet || null,
      recipient_email: params.recipient_email || null,
      content_hash: params.content_hash,
      text_content: params.text_content || null,
      storage_path: params.storage_path || null,
      file_name: params.file_name || null,
      file_size: params.file_size || null,
      status: 'active',
      expires_at: params.expires_at || null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create drop: ${error.message}`);
  return data as Drop;
}

/** Fetch a drop by ID. Public drops work without wallet. */
export async function fetchDrop(
  dropId: string,
  walletAddress?: string
): Promise<Drop | null> {
  const { data, error } = await supabase
    .from('drops')
    .select('*')
    .eq('id', dropId)
    .headers(getHeaders(walletAddress))
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch drop: ${error.message}`);
  return data as Drop | null;
}

/** Fetch all drops created by a wallet (for dashboard). */
export async function fetchMyDrops(walletAddress: string): Promise<Drop[]> {
  const { data, error } = await supabase
    .from('drops')
    .select('*')
    .headers(getHeaders(walletAddress))
    .eq('sender_wallet', walletAddress)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch drops: ${error.message}`);
  return (data as Drop[]) || [];
}

/** Fetch drops where the connected wallet is the recipient (for inbox). */
export async function fetchInboxDrops(walletAddress: string): Promise<Drop[]> {
  const { data, error } = await supabase
    .from('drops')
    .select('*')
    .headers(getHeaders(walletAddress))
    .eq('recipient_wallet', walletAddress)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch inbox: ${error.message}`);
  return (data as Drop[]) || [];
}

/** Mark a drop as opened — updates opened_at and status. */
export async function markDropOpened(
  dropId: string,
  walletAddress?: string
): Promise<void> {
  const { error } = await supabase
    .from('drops')
    .update({
      status: 'opened',
      opened_at: new Date().toISOString(),
    })
    .eq('id', dropId)
    .headers(getHeaders(walletAddress));

  if (error) throw new Error(`Failed to mark drop as opened: ${error.message}`);
}

/**
 * Download a file from Supabase Storage via signed URL.
 * Opens in a new tab or triggers browser download.
 */
export async function downloadDropFile(
  storagePath: string,
  fileName: string
): Promise<void> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600, { download: fileName });

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to download: ${error?.message || 'Unknown error'}`);
  }

  // Trigger download via hidden anchor
  const a = document.createElement('a');
  a.href = data.signedUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/** Update the solana_tx field on a drop after on-chain proof is recorded. */
export async function updateDropSolanaTx(
  dropId: string,
  solanaTx: string,
  senderWallet: string
): Promise<void> {
  const { error } = await supabase
    .from('drops')
    .update({ solana_tx: solanaTx })
    .eq('id', dropId)
    .headers(getHeaders(senderWallet));

  if (error) throw new Error(`Failed to update solana_tx: ${error.message}`);
}

/** Compute the expiration timestamp string from a user selection. */
export function computeExpiresAt(
  option: 'never' | '24h' | '7d'
): string | null {
  if (option === 'never') return null;
  const now = new Date();
  if (option === '24h') {
    now.setHours(now.getHours() + 24);
  } else {
    now.setDate(now.getDate() + 7);
  }
  return now.toISOString();
}