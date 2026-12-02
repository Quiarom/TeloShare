import type { Drop } from '../shared/dropTypes';
import { getSupabaseAdmin } from './db';

export const STORAGE_BUCKET = 'drops';
export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 100_000;

export function isDropExpired(drop: Drop): boolean {
  return Boolean(drop.expires_at && new Date(drop.expires_at).getTime() <= Date.now());
}

export function canReadDrop(drop: Drop, walletAddress?: string | null): boolean {
  if (walletAddress && drop.sender_wallet === walletAddress) return true;
  if (isDropExpired(drop)) return false;
  if (drop.access_mode === 'public') return true;
  if (drop.access_mode === 'wallet') {
    return Boolean(walletAddress && drop.recipient_wallet === walletAddress);
  }
  return false;
}

export function canOpenDrop(drop: Drop, walletAddress?: string | null): boolean {
  if (drop.access_mode !== 'wallet') return false;
  if (isDropExpired(drop)) return false;
  return Boolean(walletAddress && drop.recipient_wallet === walletAddress);
}

export async function fetchDropById(dropId: string): Promise<Drop | null> {
  const { data, error } = await getSupabaseAdmin()
    .from('drops')
    .select('*')
    .eq('id', dropId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Drop | null) ?? null;
}

export function sanitizeFileName(fileName: string): string {
  const baseName = fileName.replace(/\\/g, '/').split('/').pop() ?? 'file';
  const sanitized = baseName.replace(/[^\w.() -]/g, '_').slice(0, 120);
  return sanitized || 'file';
}

export function validateHexHash(value: string): boolean {
  return /^[a-f0-9]{64}$/i.test(value);
}

export function validateUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function validateSolanaTx(value: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{64,96}$/.test(value);
}

export function extractDropId(request: Request): string | null {
  const pathname = new URL(request.url).pathname;
  const match = pathname.match(/\/api\/drops\/([^/]+)(?:\/|$)/);
  if (!match) return null;
  const id = decodeURIComponent(match[1]);
  return validateUuid(id) ? id : null;
}
