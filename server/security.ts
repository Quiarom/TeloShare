import { getDropStore } from './backends';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import nacl from 'tweetnacl';
import { PublicKey } from '@solana/web3.js';

const SESSION_TTL_SECONDS = 60 * 60;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

function sessionSecret(): string {
  const secret = process.env.WALLET_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('WALLET_SESSION_SECRET must be configured with at least 32 characters');
  }
  return secret;
}

export interface WalletSessionPayload {
  wallet: string;
  iat: number;
  exp: number;
  jti: string;
}

function signPayload(payload: string): string {
  return createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

export function createWalletSession(walletAddress: string): { token: string; expiresAt: string } {
  const now = Math.floor(Date.now() / 1000);
  const payload: WalletSessionPayload = {
    wallet: walletAddress,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    jti: randomUUID(),
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };
}

export function verifyWalletSession(token: string): WalletSessionPayload | null {
  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;

  const expected = base64UrlDecode(signPayload(encodedPayload));
  const actual = base64UrlDecode(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as WalletSessionPayload;
    if (!payload.wallet || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isValidSolanaAddress(value: string): boolean {
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

export function verifyWalletSignature(
  walletAddress: string,
  message: string,
  signatureBase64: string
): boolean {
  try {
    const publicKey = new PublicKey(walletAddress);
    const messageBytes = new TextEncoder().encode(message);
    const signature = new Uint8Array(Buffer.from(signatureBase64, 'base64'));
    if (signature.length !== nacl.sign.signatureLength) return false;
    return nacl.sign.detached.verify(messageBytes, signature, publicKey.toBytes());
  } catch {
    return false;
  }
}

export function bearerToken(request: Request): string | null {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  return authorization.slice('Bearer '.length).trim() || null;
}

export async function authenticatedWallet(request: Request): Promise<string | null> {
  const token = bearerToken(request);
  if (!token) return null;
  const payload = verifyWalletSession(token);
  if (!payload?.jti || await getDropStore().isSessionRevoked(payload.jti)) return null;
  return payload.wallet;
}

export async function requireWallet(request: Request): Promise<{ wallet: string } | { response: Response }> {
  const wallet = await authenticatedWallet(request);
  if (!wallet) {
    return {
      response: Response.json(
        { error: 'Wallet authentication required' },
        { status: 401, headers: { 'cache-control': 'no-store' } }
      ),
    };
  }
  return { wallet };
}
