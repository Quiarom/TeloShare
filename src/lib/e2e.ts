const TEXT_PREFIX = 'TSE1.';
const FILE_MAGIC = new Uint8Array([84, 83, 69, 49]);

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function isEncryptedText(value: string): boolean {
  return value.startsWith(TEXT_PREFIX);
}

export async function createLinkEncryptionKey(): Promise<{ key: CryptoKey; encoded: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { key, encoded: base64UrlEncode(raw) };
}

export async function importLinkEncryptionKey(encoded: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', base64UrlDecode(encoded).buffer as ArrayBuffer, 'AES-GCM', false, ['decrypt']);
}

function storageKey(dropId: string): string {
  return `teloshare-link-key:${dropId}`;
}

export function saveLinkKey(dropId: string, key: string): void {
  try {
    localStorage.setItem(storageKey(dropId), key);
  } catch {
    // The full link still carries the key when browser storage is unavailable.
  }
}

export function linkKeyFromLocation(dropId?: string): string | null {
  const hashKey = window.location.hash.startsWith('#k=') ? window.location.hash.slice(3) || null : null;
  if (hashKey && dropId && window.location.pathname === `/drop/${dropId}`) {
    let existing: string | null = null;
    try {
      existing = localStorage.getItem(storageKey(dropId));
    } catch {
      existing = null;
    }
    if (!existing) saveLinkKey(dropId, hashKey);
    return hashKey;
  }
  if (dropId) {
    try {
      return localStorage.getItem(storageKey(dropId));
    } catch {
      return null;
    }
  }
  return hashKey;
}

export function shareUrlWithKey(dropId: string): string {
  const key = linkKeyFromLocation(dropId);
  return `${window.location.origin}/drop/${dropId}${key ? `#k=${key}` : ''}`;
}

export async function encryptTextForLink(text: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  return `${TEXT_PREFIX}${base64UrlEncode(iv)}.${base64UrlEncode(ciphertext)}`;
}

export async function decryptTextFromLink(value: string, key: CryptoKey): Promise<string> {
  const [prefix, ivValue, ciphertextValue] = value.split('.');
  if (prefix !== 'TSE1' || !ivValue || !ciphertextValue) throw new Error('Formato cifrado inválido');
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64UrlDecode(ivValue).buffer as ArrayBuffer },
    key,
    base64UrlDecode(ciphertextValue).buffer as ArrayBuffer
  );
  return new TextDecoder().decode(plaintext);
}

export async function encryptBlobForLink(blob: Blob, key: CryptoKey): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer()));
  return new Blob([FILE_MAGIC, iv, ciphertext], { type: blob.type || 'application/octet-stream' });
}

export async function isEncryptedBlob(blob: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  return FILE_MAGIC.every((byte, index) => bytes[index] === byte);
}

export async function decryptBlobFromLink(blob: Blob, key: CryptoKey): Promise<Blob> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes.length < 17 || !FILE_MAGIC.every((byte, index) => bytes[index] === byte)) return blob;
  const iv = bytes.slice(4, 16);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.slice(16));
  return new Blob([plaintext]);
}
