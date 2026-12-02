import {
  BaseSignerWalletAdapter,
  WalletName,
  WalletReadyState,
} from '@solana/wallet-adapter-base';
import { Keypair, PublicKey, Transaction, type TransactionVersion, VersionedTransaction } from '@solana/web3.js';
import nacl from 'tweetnacl';

export const E2EWalletName = 'E2ETestWallet' as WalletName<'E2ETestWallet'>;

/**
 * Wallet adapter backed by a real Keypair for Playwright e2e tests.
 * Only loaded when VITE_E2E=true — never used in production.
 *
 * The keypair is read from VITE_E2E_WALLET_SECRET (JSON byte array from
 * solana-keygen). If missing, generates a fresh ephemeral keypair so the
 * adapter still loads without crashing.
 */
export class E2EWalletAdapter extends BaseSignerWalletAdapter {
  readonly name = E2EWalletName;
  readonly url = 'https://localhost';
  // Minimal inline SVG icon — avoids external asset dependency in tests
  readonly icon =
    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iOCIgZmlsbD0iIzE0ZjE5NSIvPjx0ZXh0IHg9IjE2IiB5PSIyMiIgZm9udC1zaXplPSIxMiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzA4MGEwZiIgZm9udC1mYW1pbHk9Im1vbm9zcGFjZSI+RTJFPC90ZXh0Pjwvc3ZnPg==';
  readonly supportedTransactionVersions = new Set<TransactionVersion>(['legacy', 0]);

  private readonly _keypair: Keypair;
  private _publicKey: PublicKey | null = null;
  private _connecting = false;

  // Installed only when localStorage already holds our name — meaning the
  // Playwright fixture pre-seeded it before page load. NotDetected otherwise,
  // so the wallet modal never shows this adapter to real users.
  get readyState(): WalletReadyState {
    try {
      if (
        typeof window !== 'undefined' &&
        JSON.parse(localStorage.getItem('walletName') || 'null') === E2EWalletName
      ) {
        return WalletReadyState.Installed;
      }
    } catch {
      // localStorage unavailable (SSR, sandboxed iframe, etc.)
    }
    return WalletReadyState.NotDetected;
  }

  get publicKey(): PublicKey | null {
    return this._publicKey;
  }

  get connecting(): boolean {
    return this._connecting;
  }

  constructor() {
    super();
    // Prefer window global injected by Playwright addInitScript (Vite v8+
    // no longer propagates webServer.env VITE_* to import.meta.env).
    const windowSecret =
      typeof window !== 'undefined'
        ? (window as unknown as Record<string, unknown>).__E2E_WALLET_SECRET__
        : undefined;
    const envSecret =
      (windowSecret as string | undefined) ||
      import.meta.env.VITE_E2E_WALLET_SECRET;
    if (envSecret) {
      this._keypair = Keypair.fromSecretKey(
        Uint8Array.from(JSON.parse(envSecret) as number[])
      );
    } else {
      this._keypair = Keypair.generate();
    }
  }

  async connect(): Promise<void> {
    this._connecting = true;
    try {
      this._publicKey = this._keypair.publicKey;
      this.emit('connect', this._publicKey);
    } finally {
      this._connecting = false;
    }
  }

  async disconnect(): Promise<void> {
    this._publicKey = null;
    this.emit('disconnect');
  }

  async signMessage(message: Uint8Array): Promise<Uint8Array> {
    return nacl.sign.detached(message, this._keypair.secretKey);
  }

  async signTransaction<T extends Transaction | VersionedTransaction>(
    transaction: T
  ): Promise<T> {
    if (transaction instanceof VersionedTransaction) {
      transaction.sign([this._keypair]);
    } else {
      (transaction as Transaction).partialSign(this._keypair);
    }
    return transaction;
  }

  async signAllTransactions<T extends Transaction | VersionedTransaction>(
    transactions: T[]
  ): Promise<T[]> {
    return Promise.all(transactions.map((tx) => this.signTransaction(tx)));
  }
}
