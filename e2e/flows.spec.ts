/**
 * ProofDrop — E2E test suite
 *
 * Requires:
 *   - .e2e-wallet.json present (run scripts/e2e-wallet-setup.sh once)
 *   - .env present with VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
 *   - pnpm dev reachable at localhost:5173 (Playwright starts it)
 *
 * Wallet: E2EWalletAdapter auto-connects via localStorage fixture.
 * Supabase: tests write real drops to devnet. Clean up manually if needed.
 * On-chain proof: skipped gracefully when Anchor program is not deployed.
 */

import { test, expect } from './fixtures';

// Shortened pubkey for the E2E test wallet
// solana-keygen pubkey .e2e-wallet.json → BkiqosvSQyrb5ipA7ygaUKePQ3SuGUcRfhZ8Q7h8K274
const WALLET_PREFIX = 'Bkiqo';

// Helper: wait for wallet to finish connecting (WalletMultiButton shows pubkey)
async function waitForWalletConnected(page: import('@playwright/test').Page) {
  // The wallet-adapter-react-ui WalletMultiButton shows the truncated pubkey
  // when connected. Wait until it stops showing "Connect Wallet".
  await page.waitForFunction(
    () => {
      const btn = document.querySelector('.wallet-adapter-button');
      return btn && !btn.textContent?.includes('Select Wallet') && !btn.textContent?.includes('Connecting');
    },
    { timeout: 10_000 }
  );
}

// ── 1. Landing page ──────────────────────────────────────────────────────────

test('landing page renders with correct headline', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Paste.');
  await expect(page.locator('h1')).toContainText('Drop.');
  await expect(page.locator('h1')).toContainText('Prove.');
});

test('landing page has How it Works section', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#how-it-works')).toBeVisible();
  await expect(page.getByText('Paste or Upload')).toBeVisible();
  await expect(page.getByText('Hash in the Browser')).toBeVisible();
  await expect(page.getByText('Share the Link')).toBeVisible();
  await expect(page.getByText('Verify Anytime')).toBeVisible();
});

// ── 2. Wallet auto-connect ────────────────────────────────────────────────────

test('E2E wallet auto-connects on page load', async ({ walletPage: page }) => {
  await page.goto('/');
  await waitForWalletConnected(page);

  // WalletMultiButton shows truncated pubkey when connected
  const walletBtn = page.locator('.wallet-adapter-button');
  await expect(walletBtn).not.toContainText('Select Wallet');
  await expect(walletBtn).not.toContainText('Connect Wallet');
  // Should contain part of our pubkey
  await expect(walletBtn).toContainText(WALLET_PREFIX.slice(0, 4));
});

// ── 3. Create public text drop ────────────────────────────────────────────────

test('create public text drop — full flow', async ({ walletPage: page }) => {
  await page.goto('/create');
  await waitForWalletConnected(page);

  // Fill title
  await page.fill('#drop-title', 'E2E Test Drop');

  // Content is already in Text mode by default — fill textarea
  const textarea = page.locator('textarea[id="drop-content"]');
  await textarea.fill('Hello from Playwright E2E test — ' + Date.now());

  // Access mode should default to Public Link — no change needed

  // Preview hash
  await page.getByRole('button', { name: 'Preview Hash' }).click();
  await expect(page.locator('p.font-mono.text-xs')).toBeVisible({ timeout: 5_000 });

  // Submit
  await page.getByRole('button', { name: 'Drop & Prove' }).click();

  // Success screen: share link + SHA-256 hash visible
  await expect(page.getByText('Drop created')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Share Link')).toBeVisible();
  await expect(page.getByText('SHA-256 Hash')).toBeVisible();

  // Copy the share URL for the next assertion
  const shareInput = page.locator('.font-mono').first();
  const shareUrl = await shareInput.textContent();
  expect(shareUrl).toMatch(/\/drop\//);
});

// ── 4. View public drop ───────────────────────────────────────────────────────

test('created drop is viewable via share URL', async ({ walletPage: page }) => {
  // Create a drop first
  await page.goto('/create');
  await waitForWalletConnected(page);

  const uniqueContent = `E2E viewable drop ${Date.now()}`;
  await page.fill('textarea[id="drop-content"]', uniqueContent);
  await page.getByRole('button', { name: 'Drop & Prove' }).click();
  await expect(page.getByText('Drop created')).toBeVisible({ timeout: 15_000 });

  // Extract share URL from the displayed text
  const shareBox = page.locator('div.font-mono.text-sm').first();
  const shareUrl = await shareBox.textContent();
  expect(shareUrl).toBeTruthy();

  // Navigate to the drop
  await page.goto(shareUrl!.trim());
  await expect(page.getByText(uniqueContent).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Proof Details')).toBeVisible();
});

// ── 5. Receipt page ───────────────────────────────────────────────────────────

test('receipt page loads for a public drop', async ({ walletPage: page }) => {
  // Create a drop
  await page.goto('/create');
  await waitForWalletConnected(page);

  await page.fill('textarea[id="drop-content"]', `Receipt test ${Date.now()}`);
  await page.getByRole('button', { name: 'Drop & Prove' }).click();
  await expect(page.getByText('Drop created')).toBeVisible({ timeout: 15_000 });

  // Grab share URL and derive the drop ID
  const shareBox = page.locator('div.font-mono.text-sm').first();
  const shareUrl = (await shareBox.textContent())?.trim() ?? '';
  const dropId = shareUrl.split('/drop/')[1];
  expect(dropId).toBeTruthy();

  // Navigate directly to receipt
  await page.goto(`/receipt/${dropId}`);
  await expect(page.getByText('Drop Receipt')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('A readable proof of this digital handoff.')).toBeVisible();
  await expect(page.getByText('SHA-256 Hash')).toBeVisible();
  await expect(page.getByText('Sender')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy Proof' })).toBeVisible();
});

// ── 6. Wallet-gated drop — access denied ──────────────────────────────────────

test('wallet-gated drop blocks non-recipient', async ({ walletPage: page }) => {
  // Create a wallet-gated drop targeted at SystemProgram (unreachable wallet)
  const DUMMY_RECIPIENT = '11111111111111111111111111111111';

  await page.goto('/create');
  await waitForWalletConnected(page);

  await page.fill('textarea[id="drop-content"]', `Gated test ${Date.now()}`);

  // Switch to Wallet Gate
  await page.getByRole('button', { name: 'Wallet Gate' }).click();
  await page.fill('input[aria-label="Recipient wallet address"]', DUMMY_RECIPIENT);

  await page.getByRole('button', { name: 'Drop & Prove' }).click();
  await expect(page.getByText('Drop created')).toBeVisible({ timeout: 15_000 });

  // Grab the share URL
  const shareBox = page.locator('div.font-mono.text-sm').first();
  const shareUrl = (await shareBox.textContent())?.trim() ?? '';
  expect(shareUrl).toBeTruthy();

  // Open the drop with the current wallet (not the recipient) — should be blocked
  await page.goto(shareUrl);

  // The drop should not render its content — either null/error state or empty
  // ViewDrop returns null from fetchDrop (RLS rejects) → "Drop not found" UI
  await expect(
    page.getByText('Drop not found').or(page.getByText("This drop is gated"))
  ).toBeVisible({ timeout: 10_000 });
});

// ── 7. Dashboard shows created drops ─────────────────────────────────────────

test('dashboard lists drops created by the test wallet', async ({ walletPage: page }) => {
  // Create a drop first to ensure at least one exists
  await page.goto('/create');
  await waitForWalletConnected(page);

  await page.fill('textarea[id="drop-content"]', `Dashboard test ${Date.now()}`);
  await page.getByRole('button', { name: 'Drop & Prove' }).click();
  await expect(page.getByText('Drop created')).toBeVisible({ timeout: 15_000 });

  // Go to dashboard
  await page.goto('/dashboard');
  await waitForWalletConnected(page);

  // At minimum one drop card should be visible
  await expect(page.locator('[data-testid="drop-card"]').or(
    page.getByText('E2E')
  ).first()).toBeVisible({ timeout: 8_000 });
});
