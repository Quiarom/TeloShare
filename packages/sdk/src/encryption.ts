const TEXT_PREFIX = 'TSE1.';
const FILE_MAGIC = new Uint8Array([84, 83, 69, 49]);

function base64UrlEncode(bytes: Uint8Array): string {
  const base64 = typeof Buffer !== 'undefined'
    ? Buffer.from(bytes).toString('base64')
    : btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(padded, 'base64'));
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

export async function createLinkEncryptionKey(): Promise<{ key: CryptoKey; encoded: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { key, encoded: base64UrlEncode(raw) };
}

export async function importLinkEncryptionKey(encoded: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', base64UrlDecode(encoded).buffer as ArrayBuffer, 'AES-GCM', false, ['decrypt']);
}

export function isEncryptedText(value: string): boolean {
  return value.startsWith(TEXT_PREFIX);
}

export async function encryptTextForLink(text: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  return `${TEXT_PREFIX}${base64UrlEncode(iv)}.${base64UrlEncode(ciphertext)}`;
}

export async function decryptTextFromLink(value: string, encodedKey: string): Promise<string> {
  const [prefix, ivValue, ciphertextValue] = value.split('.');
  if (prefix !== 'TSE1' || !ivValue || !ciphertextValue) throw new Error('Invalid encrypted text envelope');
  const key = await importLinkEncryptionKey(encodedKey);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64UrlDecode(ivValue).buffer as ArrayBuffer },
    key,
    base64UrlDecode(ciphertextValue).buffer as ArrayBuffer,
  );
  return new TextDecoder().decode(plaintext);
}

export async function encryptBlobForLink(blob: Blob, key: CryptoKey): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer()));
  return new Blob([FILE_MAGIC, iv, ciphertext], { type: 'application/octet-stream' });
}

export async function isEncryptedBlob(blob: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  return FILE_MAGIC.every((byte, index) => bytes[index] === byte);
}

export async function decryptBlobFromLink(blob: Blob, encodedKey: string): Promise<Blob> {
  if (!(await isEncryptedBlob(blob))) throw new Error('Invalid encrypted file envelope');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const key = await importLinkEncryptionKey(encodedKey);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(4, 16) }, key, bytes.slice(16));
  return new Blob([plaintext]);
}
