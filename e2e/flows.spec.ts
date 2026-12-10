/**
 * TeLoShare — E2E test suite
 *
 * These tests exercise the real browser and wallet-adapter flow while mocking
 * the server API. They validate UI contracts and client behavior without
 * requiring a live Supabase project in CI.
 */

import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

async function waitForWalletConnected(page: Page) {
  await page.waitForFunction(
    () => {
      const btn = document.querySelector('.wallet-adapter-button');
      return btn && !btn.textContent?.includes('Select Wallet') && !btn.textContent?.includes('Connecting');
    },
    { timeout: 10_000 }
  );
}

async function createPublicTextDrop(page: Page, content: string): Promise<string> {
  await page.goto('/create');
  await waitForWalletConnected(page);
  await page.fill('textarea#drop-content', content);
  await page.getByRole('button', { name: 'Link público' }).click();
  await page.getByRole('button', { name: 'Crear share' }).click();
  await expect(page.getByRole('heading', { name: 'Listo.' })).toBeVisible({ timeout: 15_000 });

  const shareText = await page.locator('text=/\\/drop\\//').first().textContent();
  expect(shareText).toBeTruthy();
  return shareText!.trim();
}

test('landing page renders the current value proposition', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Comparte por link.');
  await expect(page.locator('h1')).toContainText('Abre con wallet.');
});

test('landing page explains the sharing flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#how-it-works')).toBeVisible();
  await expect(page.getByText('Creas un share.')).toBeVisible();
  await expect(page.getByText('Decides quién lo abre.')).toBeVisible();
  await expect(page.getByText('Sin cuentas raras.')).toBeVisible();
  await expect(page.getByText('Quedan los detalles.')).toBeVisible();
});

test('E2E wallet auto-connects on page load', async ({ walletPage: page }) => {
  await page.goto('/');
  await waitForWalletConnected(page);
  const walletBtn = page.locator('.wallet-adapter-button');
  await expect(walletBtn).not.toContainText('Select Wallet');
  await expect(walletBtn).not.toContainText('Connect Wallet');
});

test('create public text drop — full flow', async ({ walletPage: page }) => {
  await page.goto('/create');
  await waitForWalletConnected(page);

  await page.fill('#drop-title', 'E2E Test Drop');
  await page.fill('textarea#drop-content', `Hello from Playwright E2E test — ${Date.now()}`);
  await page.getByRole('button', { name: 'Link público' }).click();

  await page.getByRole('button', { name: 'Ver huella' }).click();
  await expect(page.getByText('Huella SHA-256')).toBeVisible({ timeout: 5_000 });

  await page.getByRole('button', { name: 'Crear share' }).click();
  await expect(page.getByRole('heading', { name: 'Listo.' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Link del share')).toBeVisible();
  await expect(page.getByText('Huella del contenido')).toBeVisible();
});

test('created public drop is viewable via share URL', async ({ walletPage: page }) => {
  const uniqueContent = `E2E viewable drop ${Date.now()}`;
  const shareUrl = await createPublicTextDrop(page, uniqueContent);

  expect(shareUrl).toContain('#k=');
  await page.goto(shareUrl);
  await expect(page.getByText(uniqueContent).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Detalles del envío')).toBeVisible();
});

test('encrypted share cannot be read without the link key fragment', async ({ walletPage: page }) => {
  const shareUrl = await createPublicTextDrop(page, `Encrypted key test ${Date.now()}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(shareUrl.split('#')[0]);
  await expect(page.getByText('Este share está cifrado.')).toBeVisible({ timeout: 10_000 });
});

test('dashboard preserves the local encryption key in share links', async ({ walletPage: page }) => {
  await createPublicTextDrop(page, `Dashboard key test ${Date.now()}`);
  await page.goto('/dashboard');
  const href = await page.getByTitle('Abrir share').first().getAttribute('href');
  expect(href).toContain('#k=');
});

test('receipt page loads for a public drop', async ({ walletPage: page }) => {
  const shareUrl = await createPublicTextDrop(page, `Receipt test ${Date.now()}`);
  const dropId = shareUrl.split('/drop/')[1];
  expect(dropId).toBeTruthy();

  await page.goto(`/receipt/${dropId}`);
  await expect(page.getByRole('heading', { name: 'Detalles del share' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Huella del contenido', { exact: true })).toBeVisible();
  await expect(page.getByText('Remitente', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copiar detalles' })).toBeVisible();
});

test('wallet-gated drop cannot be read without wallet authorization', async ({ walletPage: page }) => {
  await page.goto('/create');
  await waitForWalletConnected(page);

  await page.fill('textarea#drop-content', `Gated test ${Date.now()}`);
  await page.getByRole('button', { name: 'Solo con wallet' }).click();
  await page.fill('input[aria-label="Dirección de wallet destinataria"]', '11111111111111111111111111111111');
  await page.getByRole('button', { name: 'Crear share' }).click();
  await expect(page.getByRole('heading', { name: 'Listo.' })).toBeVisible({ timeout: 15_000 });

  const shareText = await page.locator('text=/\\/drop\\//').first().textContent();
  const dropId = shareText!.trim().split('/drop/')[1];
  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/drops/${id}`);
    return res.status;
  }, dropId);

  expect(response).toBe(404);
});

test('dashboard lists drops created by the connected wallet', async ({ walletPage: page }) => {
  await createPublicTextDrop(page, `Dashboard test ${Date.now()}`);

  await page.goto('/dashboard');
  await waitForWalletConnected(page);
  await expect(page.getByRole('heading', { name: 'Mis shares' })).toBeVisible();
  await expect(page.getByText('Link público').first()).toBeVisible({ timeout: 8_000 });
});

test('failed file upload rolls back the created drop', async ({ walletPage: page }) => {
  await page.route('**/storage.test/**', async (route) => {
    await route.fulfill({ status: 500, body: 'storage unavailable' });
  });

  await page.goto('/create');
  await waitForWalletConnected(page);
  await page.getByRole('button', { name: 'Archivo' }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'rollback-test.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('upload failure rollback test'),
  });
  await page.getByRole('button', { name: 'Link público' }).click();

  const rollbackRequest = page.waitForRequest((request) =>
    request.method() === 'DELETE' && /\/api\/drops\/[0-9a-f-]{36}/i.test(request.url())
  );
  await page.getByRole('button', { name: 'Crear share' }).click();

  await expect(page.getByText(/No se pudo subir el archivo y el share se revirtió/)).toBeVisible({ timeout: 15_000 });
  await rollbackRequest;
  await expect(page.getByRole('heading', { name: 'Listo.' })).toHaveCount(0);
});
