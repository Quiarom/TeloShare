#!/usr/bin/env node
/**
 * Records a short real-browser product demo as WebM.
 * Run a live app first, for example `pnpm dev`, then:
 *
 *   node scripts/capture-demo.mjs http://localhost:5173
 */
import { mkdirSync, readFileSync, readdirSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { Keypair } from '@solana/web3.js';

const baseUrl = (process.argv[2] || 'http://localhost:5173').replace(/\/$/, '');
const videoDir = 'test-results/demo-video';
mkdirSync(videoDir, { recursive: true });

let secret;
try {
  secret = readFileSync('.e2e-wallet.json', 'utf8').trim();
} catch {
  secret = JSON.stringify(Array.from(Keypair.generate().secretKey));
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
});
await context.addInitScript((walletSecret) => {
  window.__E2E_WALLET_SECRET__ = walletSecret;
  localStorage.setItem('walletName', JSON.stringify('E2ETestWallet'));
}, secret);

const page = await context.newPage();
const unique = Date.now();
const content = `Entrega verificable TeLoShare\nHash local + acceso controlado\n${unique}`;

await page.goto(baseUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(1400);
await page.locator('#how-it-works').scrollIntoViewIfNeeded();
await page.waitForTimeout(1400);

await page.goto(`${baseUrl}/create`);
await page.waitForFunction(() => {
  const button = document.querySelector('.wallet-adapter-button');
  return button && !button.textContent?.includes('Select Wallet') && !button.textContent?.includes('Connecting');
}, undefined, { timeout: 15_000 });

await page.fill('#drop-title', `Demo entrega ${unique}`);
await page.fill('textarea#drop-content', content);
await page.getByRole('button', { name: 'Link público' }).click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: 'Ver huella' }).click();
await page.waitForTimeout(900);
await page.getByRole('button', { name: 'Crear share' }).click();
await page.getByRole('heading', { name: 'Listo.' }).waitFor({ timeout: 20_000 });
await page.waitForTimeout(1500);

const shareText = await page.locator('text=/\\/drop\\//').first().textContent();
const sharePath = new URL(shareText.trim()).pathname;
await page.goto(`${baseUrl}${sharePath}`, { waitUntil: 'networkidle' });
await page.getByText(content.split('\n')[0]).first().waitFor({ timeout: 15_000 });
await page.waitForTimeout(1800);

const dropId = sharePath.split('/drop/')[1];
await page.goto(`${baseUrl}/receipt/${dropId}`, { waitUntil: 'networkidle' });
await page.getByRole('heading', { name: 'Detalles del share' }).waitFor({ timeout: 15_000 });
await page.waitForTimeout(1800);

await context.close();
await browser.close();

const videos = readdirSync(videoDir).filter((name) => name.endsWith('.webm'));
if (!videos.length) throw new Error('No demo video was produced');
const latest = videos.map((name) => join(videoDir, name)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
mkdirSync('docs/assets', { recursive: true });
renameSync(latest, 'docs/assets/demo.webm');
console.log('Demo video written to docs/assets/demo.webm');
