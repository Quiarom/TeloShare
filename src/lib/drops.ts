import { supabase, getWalletClient, type Drop } from './supabaseClient';

const STORAGE_BUCKET = 'drops';

export async function uploadDropFile(
  file: File,
  senderWallet: string,
  dropId: string
): Promise<string> {
  const storagePath = `${senderWallet}/${dropId}/${file.name}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, { cacheControl: '3600', upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return storagePath;
}

export async function getDropFileUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data?.signedUrl)
    throw new Error(`Failed to get file URL: ${error?.message ?? 'Unknown error'}`);
  return data.signedUrl;
}

export async function updateDropStoragePath(
  dropId: string,
  storagePath: string,
  senderWallet: string
): Promise<void> {
  const { error } = await getWalletClient(senderWallet)
    .from('drops')
    .update({ storage_path: storagePath })
    .eq('id', dropId);
  if (error) throw new Error(`Failed to update storage path: ${error.message}`);
}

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
  const { data, error } = await getWalletClient(params.sender_wallet)
    .from('drops')
    .insert({
      title: params.title,
      description: params.description ?? null,
      content_type: params.content_type,
      access_mode: params.access_mode,
      sender_wallet: params.sender_wallet,
      recipient_wallet: params.recipient_wallet ?? null,
      recipient_email: params.recipient_email ?? null,
      content_hash: params.content_hash,
      text_content: params.text_content ?? null,
      storage_path: params.storage_path ?? null,
      file_name: params.file_name ?? null,
      file_size: params.file_size ?? null,
      status: 'active',
      expires_at: params.expires_at ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create drop: ${error.message}`);
  return data as Drop;
}

export async function fetchDrop(
  dropId: string,
  walletAddress?: string
): Promise<Drop | null> {
  const { data, error } = await getWalletClient(walletAddress)
    .from('drops')
    .select('*')
    .eq('id', dropId)
    .maybeSingle();
  if (error) throw new Error(`Failed to fetch drop: ${error.message}`);
  return data as Drop | null;
}

export async function fetchMyDrops(walletAddress: string): Promise<Drop[]> {
  const { data, error } = await getWalletClient(walletAddress)
    .from('drops')
    .select('*')
    .eq('sender_wallet', walletAddress)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch drops: ${error.message}`);
  return (data as Drop[]) ?? [];
}

export async function fetchInboxDrops(walletAddress: string): Promise<Drop[]> {
  const { data, error } = await getWalletClient(walletAddress)
    .from('drops')
    .select('*')
    .eq('recipient_wallet', walletAddress)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch inbox: ${error.message}`);
  return (data as Drop[]) ?? [];
}

export async function markDropOpened(
  dropId: string,
  walletAddress?: string
): Promise<void> {
  const { error } = await getWalletClient(walletAddress)
    .from('drops')
    .update({ status: 'opened', opened_at: new Date().toISOString() })
    .eq('id', dropId);
  if (error) throw new Error(`Failed to mark drop as opened: ${error.message}`);
}

export async function downloadDropFile(
  storagePath: string,
  fileName: string
): Promise<void> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600, { download: fileName });
  if (error || !data?.signedUrl)
    throw new Error(`Failed to download: ${error?.message ?? 'Unknown error'}`);
  const a = document.createElement('a');
  a.href = data.signedUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function updateDropSolanaTx(
  dropId: string,
  solanaTx: string,
  senderWallet: string
): Promise<void> {
  const { error } = await getWalletClient(senderWallet)
    .from('drops')
    .update({ solana_tx: solanaTx })
    .eq('id', dropId);
  if (error) throw new Error(`Failed to update solana_tx: ${error.message}`);
}

export function computeExpiresAt(option: 'never' | '24h' | '7d'): string | null {
  if (option === 'never') return null;
  const now = new Date();
  if (option === '24h') now.setHours(now.getHours() + 24);
  else now.setDate(now.getDate() + 7);
  return now.toISOString();
}
