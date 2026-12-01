import { randomUUID } from 'crypto';
import type { Page, Route } from '@playwright/test';
import type { Drop } from '../shared/dropTypes';

export const TEST_WALLET = 'BkiqosvSQyrb5ipA7ygaUKePQ3SuGUcRfhZ8Q7h8K274';
export const TEST_TOKEN = 'e2e-wallet-session';

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

function hasAuth(authHeader: string | undefined): boolean {
  return authHeader === `Bearer ${TEST_TOKEN}`;
}

export async function installMockApi(page: Page): Promise<void> {
  const drops: Drop[] = [];
  let walletAddress = TEST_WALLET;

  await page.route('**/storage.test/**', async (route) => {
    await route.fulfill({ status: 200, body: '{}' });
  });

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/\/$/, '') || '/';
    const method = request.method();
    const authHeader = request.headers().authorization;

    if (method === 'POST' && path === '/api/auth/challenge') {
      const body = request.postDataJSON() as { walletAddress?: string };
      if (body.walletAddress) walletAddress = body.walletAddress;
      return json(route, {
        nonce: randomUUID(),
        message: 'TeLoShare e2e authentication challenge',
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      }, 201);
    }

    if (method === 'POST' && path === '/api/auth/verify') {
      return json(route, {
        token: TEST_TOKEN,
        expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
      });
    }

    if (method === 'POST' && path === '/api/drops') {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      const body = request.postDataJSON() as Partial<Drop> & { expires_at?: string | null };
      const now = new Date().toISOString();
      const drop: Drop = {
        id: randomUUID(),
        title: body.title || 'Untitled',
        description: body.description ?? null,
        content_type: body.content_type || 'text',
        access_mode: body.access_mode || 'public',
        sender_wallet: walletAddress,
        recipient_wallet: body.recipient_wallet ?? null,
        recipient_email: null,
        content_hash: body.content_hash || '0'.repeat(64),
        text_content: body.text_content ?? null,
        storage_path: body.content_type === 'text' ? null : `${walletAddress}/${randomUUID()}/${body.file_name}`,
        file_name: body.file_name ?? null,
        file_size: body.file_size ?? null,
        status: 'active',
        expires_at: body.expires_at ?? null,
        solana_tx: null,
        ai_summary: null,
        ai_category: null,
        created_at: now,
        opened_at: null,
      };
      drops.unshift(drop);
      return json(route, {
        drop,
        upload: drop.storage_path
          ? { path: drop.storage_path, token: 'e2e-upload', signedUrl: 'https://storage.test/upload' }
          : undefined,
      }, 201);
    }

    if (method === 'GET' && path === '/api/drops/mine') {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      return json(route, { drops: drops.filter((drop) => drop.sender_wallet === walletAddress) });
    }

    if (method === 'GET' && path === '/api/drops/inbox') {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      return json(route, { drops: drops.filter((drop) => drop.recipient_wallet === walletAddress) });
    }

    const dropMatch = path.match(/^\/api\/drops\/([0-9a-f-]{36})(\/open|\/solana)?$/i);
    if (!dropMatch) return json(route, { error: 'API route not found' }, 404);

    const drop = drops.find((item) => item.id === dropMatch[1]);
    if (!drop) return json(route, { error: 'Drop not found' }, 404);
    const action = dropMatch[2] ?? '';
    const isExpired = Boolean(drop.expires_at && new Date(drop.expires_at).getTime() <= Date.now());
    const authenticated = hasAuth(authHeader);
    const canRead =
      (!isExpired && drop.access_mode === 'public') ||
      (authenticated && (drop.sender_wallet === walletAddress || drop.recipient_wallet === walletAddress));

    if (method === 'DELETE' && !action) {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      if (drop.sender_wallet !== walletAddress) return json(route, { error: 'Only the sender can delete this drop' }, 403);
      drops.splice(drops.findIndex((item) => item.id === drop.id), 1);
      return json(route, { deleted: true });
    }

    if (method === 'GET' && !action) {
      if (!canRead) return json(route, { error: 'Drop not found' }, 404);
      return json(route, {
        drop,
        fileUrl: drop.storage_path ? 'https://storage.test/file' : undefined,
      });
    }

    if (method === 'POST' && action === '/open') {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      if (drop.recipient_wallet !== walletAddress) return json(route, { error: 'Only the recipient can mark this drop as opened' }, 403);
      drop.status = 'opened';
      drop.opened_at = new Date().toISOString();
      return json(route, { drop });
    }

    if (method === 'POST' && action === '/solana') {
      if (!hasAuth(authHeader)) return json(route, { error: 'Wallet authentication required' }, 401);
      const body = request.postDataJSON() as { solanaTx?: string };
      drop.solana_tx = body.solanaTx ?? null;
      return json(route, { drop });
    }

    return json(route, { error: 'Method not allowed' }, 405);
  });
}
