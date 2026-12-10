import { apiFetch } from './api';
import { decryptBlobFromLink, isEncryptedBlob, saveLinkKey } from './e2e';
import { authedApiFetch, type WalletSigner } from './walletAuth';
import type {
  CreateDropRequest,
  CreateDropResponse,
  Drop,
  DropResponse,
  DropsResponse,
  SignedUploadTarget,
} from '../../shared/dropTypes';

export async function createDrop(
  params: Omit<CreateDropRequest, 'sender_wallet'>,
  wallet: WalletSigner
): Promise<CreateDropResponse> {
  return authedApiFetch<CreateDropResponse>('/api/drops', wallet, {
    method: 'POST',
    body: params,
  });
}

export async function uploadDropFile(file: Blob, upload: SignedUploadTarget, fileName = 'file'): Promise<void> {
  const formData = new FormData();
  formData.append('cacheControl', '3600');
  formData.append('', file, fileName);

  const response = await fetch(upload.signedUrl, {
    method: 'PUT',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`);
  }
}

export async function deleteDrop(dropId: string, wallet: WalletSigner): Promise<void> {
  await authedApiFetch<{ deleted: boolean }>(`/api/drops/${dropId}`, wallet, { method: 'DELETE' });
}

export async function fetchDrop(dropId: string, wallet?: WalletSigner): Promise<DropResponse> {
  try {
    return await apiFetch<DropResponse>(`/api/drops/${dropId}`);
  } catch (error) {
    if (!wallet?.publicKey) throw error;
    return authedApiFetch<DropResponse>(`/api/drops/${dropId}`, wallet);
  }
}

export async function fetchMyDrops(wallet: WalletSigner): Promise<Drop[]> {
  const response = await authedApiFetch<DropsResponse>('/api/drops/mine', wallet);
  return response.drops;
}

export async function fetchInboxDrops(wallet: WalletSigner): Promise<Drop[]> {
  const response = await authedApiFetch<DropsResponse>('/api/drops/inbox', wallet);
  return response.drops;
}

export async function markDropOpened(dropId: string, wallet: WalletSigner): Promise<void> {
  await authedApiFetch<DropResponse>(`/api/drops/${dropId}/open`, wallet, { method: 'POST' });
}

export async function downloadDropFile(fileUrl: string, fileName: string, encryptionKey?: CryptoKey, dropId?: string, encodedKey?: string): Promise<void> {
  const response = await fetch(fileUrl);
  if (!response.ok) throw new Error('No se pudo descargar el archivo.');
  let blob = await response.blob();
  if (await isEncryptedBlob(blob)) {
    if (!encryptionKey) throw new Error('Falta la clave del link para descifrar este archivo.');
    blob = await decryptBlobFromLink(blob, encryptionKey);
    if (dropId && encodedKey) saveLinkKey(dropId, encodedKey);
  }
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}

export async function updateDropSolanaTx(
  dropId: string,
  solanaTx: string,
  wallet: WalletSigner
): Promise<void> {
  await authedApiFetch<DropResponse>(`/api/drops/${dropId}/solana`, wallet, {
    method: 'POST',
    body: { solanaTx },
  });
}

export function computeExpiresAt(option: 'never' | '24h' | '7d'): string | null {
  if (option === 'never') return null;
  const now = new Date();
  if (option === '24h') now.setHours(now.getHours() + 24);
  else now.setDate(now.getDate() + 7);
  return now.toISOString();
}
