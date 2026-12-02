import { test as base, expect, type Page } from '@playwright/test';
import { installMockApi } from './mockApi';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Keypair } from '@solana/web3.js';

export type WalletFixtures = {
  walletPage: Page;
};

// Read the e2e keypair — same logic as playwright.config.ts.
// Injected via window.__E2E_WALLET_SECRET__ because Vite v8 no longer
// propagates process.env.VITE_* to import.meta.env at dev-server runtime.
// Use process.cwd() — __dirname is undefined in ESM ("type":"module").
function loadWalletSecret(): string {
  try {
    return readFileSync(resolve(process.cwd(), '.e2e-wallet.json'), 'utf-8').trim();
  } catch {
    return JSON.stringify(Array.from(Keypair.generate().secretKey));
  }
}

const walletSecret = loadWalletSecret();

// Block the Noah AI preview overlay — it covers the entire app in headless
// Chromium and makes all interactive elements unreachable.
async function blockNoahOverlay(page: Page) {
  await page.route('**trynoah.ai**', route => route.abort());
}

export const test = base.extend<WalletFixtures>({
  // Override base `page` so landing tests are also clean.
  page: async ({ page }, use) => {
    await blockNoahOverlay(page);
    await installMockApi(page);
    await use(page);
  },

  // `walletPage` additionally pre-connects the E2E wallet via localStorage.
  // WalletProvider reads `localStorage.walletName` on mount and auto-connects
  // to the matching adapter. E2EWalletAdapter.connect() resolves synchronously,
  // so the wallet is ready by the time the first render finishes.
  walletPage: async ({ page }, use) => {
    await blockNoahOverlay(page);
    await page.addInitScript((secret) => {
      localStorage.setItem('walletName', JSON.stringify('E2ETestWallet'));
      if (secret) {
        // Bypass import.meta.env — adapter reads this global in its constructor.
        (window as unknown as Record<string, unknown>).__E2E_WALLET_SECRET__ = secret;
      }
    }, walletSecret);
    await use(page);
  },
});

export { expect };
