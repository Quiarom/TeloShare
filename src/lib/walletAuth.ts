import type { PublicKey } from '@solana/web3.js';
import { apiFetch, ApiError } from './api';
import type { AuthChallengeResponse, AuthVerifyResponse } from '../../shared/dropTypes';

export interface WalletSigner {
  publicKey: PublicKey | null;
  signMessage?: (message: Uint8Array) => Promise<Uint8Array>;
}

function sessionKey(walletAddress: string): string {
  return `teloshare-wallet-session:${walletAddress}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function isSessionValid(token: string): boolean {
  try {
    const [encodedPayload] = token.split('.');
    const payload = JSON.parse(atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return Boolean(payload.exp && payload.exp > Math.floor(Date.now() / 1000) + 30);
  } catch {
    return false;
  }
}

export function clearWalletSession(walletAddress: string): void {
  sessionStorage.removeItem(sessionKey(walletAddress));
}


export async function revokeWalletSession(walletAddress: string): Promise<void> {
  const key = sessionKey(walletAddress);
  const token = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  if (!token) return;
  try {
    await apiFetch('/api/auth/logout', { method: 'POST', token });
  } catch {
    // Local session is already cleared; server expiry remains the fallback.
  }
}

export async function ensureWalletSession(wallet: WalletSigner): Promise<string> {
  if (!wallet.publicKey) throw new Error('Connect a wallet first');
  const walletAddress = wallet.publicKey.toBase58();
  const key = sessionKey(walletAddress);
  const cached = sessionStorage.getItem(key);
  if (cached && isSessionValid(cached)) return cached;
  sessionStorage.removeItem(key);

  if (!wallet.signMessage) {
    throw new Error('This wallet does not support message signing');
  }

  const challenge = await apiFetch<AuthChallengeResponse>('/api/auth/challenge', {
    method: 'POST',
    body: { walletAddress },
  });

  const signatureBytes = await wallet.signMessage(new TextEncoder().encode(challenge.message));
  const verified = await apiFetch<AuthVerifyResponse>('/api/auth/verify', {
    method: 'POST',
    body: {
      walletAddress,
      nonce: challenge.nonce,
      signature: bytesToBase64(signatureBytes),
    },
  });

  if (!wallet.publicKey || wallet.publicKey.toBase58() !== walletAddress) {
    void apiFetch('/api/auth/logout', { method: 'POST', token: verified.token }).catch(() => undefined);
    throw new Error('Wallet disconnected before authentication completed');
  }
  sessionStorage.setItem(key, verified.token);
  return verified.token;
}

export async function authedApiFetch<T>(
  path: string,
  wallet: WalletSigner,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {}
): Promise<T> {
  const token = await ensureWalletSession(wallet);
  try {
    return await apiFetch<T>(path, { ...options, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && wallet.publicKey) {
      clearWalletSession(wallet.publicKey.toBase58());
    }
    throw error;
  }
}
