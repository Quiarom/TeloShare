import { timingSafeEqual } from 'node:crypto';
import { cleanupExpiredDrops } from '../cleanup';
import { apiError, json, methodNotAllowed, withErrorHandling } from '../http';
import { bearerToken } from '../security';

function configuredCronSecret(): string | null {
  const candidates = [process.env.CLEANUP_CRON_SECRET, process.env.CRON_SECRET];
  return candidates.find((secret) => secret && secret.length >= 32) ?? null;
}

function secretsEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handleCleanupExpired(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    if (!['GET', 'POST'].includes(request.method)) return methodNotAllowed();
    const secret = configuredCronSecret();
    if (!secret) return apiError('Expired cleanup endpoint is disabled', 404);
    const token = bearerToken(request);
    if (!token || !secretsEqual(token, secret)) return apiError('Valid cron bearer token required', 401);
    return json(await cleanupExpiredDrops());
  });
}
