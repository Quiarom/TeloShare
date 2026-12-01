import { createHash, randomUUID } from 'node:crypto';
import { getSupabaseAdmin, logSecurityEvent } from '../db';
import { apiError, json, readJson, withErrorHandling } from '../http';
import {
  createWalletSession,
  isValidSolanaAddress,
  verifyWalletSignature,
} from '../security';

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const CHALLENGE_RATE_LIMIT = 30;
const CHALLENGE_RATE_WINDOW_MS = 10 * 60 * 1000;

function ipHash(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'unknown';
  return createHash('sha256').update(ip).digest('hex');
}

export async function handleAuthChallenge(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const body = await readJson(request);
    const walletAddress = typeof body?.walletAddress === 'string' ? body.walletAddress.trim() : '';
    if (!walletAddress || !isValidSolanaAddress(walletAddress)) {
      return apiError('Valid walletAddress is required', 400);
    }

    const supabase = getSupabaseAdmin();
    const ip = ipHash(request);
    const windowStart = new Date(Date.now() - CHALLENGE_RATE_WINDOW_MS).toISOString();
    await supabase.from('wallet_challenges').delete().lt('expires_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    const { count, error: countError } = await supabase
      .from('wallet_challenges')
      .select('nonce', { count: 'exact', head: true })
      .eq('ip_hash', ip)
      .gte('created_at', windowStart);
    if (countError) throw new Error(countError.message);
    if ((count ?? 0) >= CHALLENGE_RATE_LIMIT) return apiError('Too many authentication challenges', 429);

    const nonce = randomUUID();
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
    const host = new URL(request.url).host;
    const message = [
      'TeLoShare wallet authentication',
      `Domain: ${host}`,
      `Wallet: ${walletAddress}`,
      `Nonce: ${nonce}`,
      `Expires at: ${expiresAt.toISOString()}`,
      '',
      'Signing this message proves wallet control and does not authorize a blockchain transaction.',
    ].join('\n');

    const { error } = await getSupabaseAdmin().from('wallet_challenges').insert({
      nonce,
      wallet_address: walletAddress,
      challenge: message,
      ip_hash: ip,
      expires_at: expiresAt.toISOString(),
    });
    if (error) throw new Error(error.message);

    await logSecurityEvent({ eventType: 'auth_challenge_created', walletAddress });
    return json({ nonce, message, expiresAt: expiresAt.toISOString() }, 201);
  });
}

export async function handleAuthVerify(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const body = await readJson(request);
    const walletAddress = typeof body?.walletAddress === 'string' ? body.walletAddress.trim() : '';
    const nonce = typeof body?.nonce === 'string' ? body.nonce.trim() : '';
    const signature = typeof body?.signature === 'string' ? body.signature.trim() : '';

    if (!walletAddress || !nonce || !signature || !isValidSolanaAddress(walletAddress)) {
      return apiError('walletAddress, nonce and signature are required', 400);
    }

    const supabase = getSupabaseAdmin();
    const { data: challenge, error: challengeError } = await supabase
      .from('wallet_challenges')
      .select('*')
      .eq('nonce', nonce)
      .eq('wallet_address', walletAddress)
      .maybeSingle();

    if (challengeError) throw new Error(challengeError.message);
    if (!challenge || challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now()) {
      await logSecurityEvent({ eventType: 'auth_fail', walletAddress, metadata: { reason: 'invalid_challenge' } });
      return apiError('Invalid or expired challenge', 401);
    }

    if (!verifyWalletSignature(walletAddress, challenge.challenge, signature)) {
      await logSecurityEvent({ eventType: 'auth_fail', walletAddress, metadata: { reason: 'invalid_signature' } });
      return apiError('Invalid wallet signature', 401);
    }

    const { data: consumed, error: consumeError } = await supabase
      .from('wallet_challenges')
      .update({ consumed_at: new Date().toISOString() })
      .eq('nonce', nonce)
      .is('consumed_at', null)
      .select('nonce')
      .maybeSingle();

    if (consumeError) throw new Error(consumeError.message);
    if (!consumed) {
      await logSecurityEvent({ eventType: 'auth_fail', walletAddress, metadata: { reason: 'challenge_replay' } });
      return apiError('Challenge already used', 401);
    }

    const session = createWalletSession(walletAddress);
    await logSecurityEvent({ eventType: 'auth_success', walletAddress });
    return json(session);
  });
}
