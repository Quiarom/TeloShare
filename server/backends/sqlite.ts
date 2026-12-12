import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Drop } from '../../shared/dropTypes';
import type { DropStore, WalletChallenge } from './types';

const DROP_COLUMNS = [
  'title', 'description', 'content_type', 'access_mode', 'sender_wallet', 'recipient_wallet',
  'recipient_email', 'content_hash', 'text_content', 'storage_path', 'file_name', 'file_size',
  'status', 'expires_at', 'solana_tx', 'ai_summary', 'ai_category', 'opened_at',
] as const;

function databasePath(): string {
  const configured = process.env.SQLITE_DATABASE_PATH?.trim();
  return configured || join(homedir(), '.teloshare', 'teloshare.db');
}

function rowToDrop(row: unknown): Drop {
  return row as Drop;
}

export class SqliteDropStore implements DropStore {
  private readonly db: Database.Database;

  constructor(path = databasePath()) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    if (path !== ':memory:') {
      const resolvedPath = resolve(path);
      const servedRoot = resolve(process.cwd());
      if (resolvedPath.startsWith(`${servedRoot}/`)) {
        throw new Error('SQLITE_DATABASE_PATH must not be inside the application web root');
      }
    }
    this.db = new Database(path);
    this.db.pragma('journal_mode = DELETE');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS drops (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        description TEXT,
        content_type TEXT NOT NULL CHECK (content_type IN ('text', 'image', 'file')),
        access_mode TEXT NOT NULL CHECK (access_mode IN ('public', 'wallet', 'email')),
        sender_wallet TEXT NOT NULL,
        recipient_wallet TEXT,
        recipient_email TEXT,
        content_hash TEXT NOT NULL,
        text_content TEXT,
        storage_path TEXT,
        file_name TEXT,
        file_size INTEGER,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'opened', 'expired')),
        expires_at TEXT,
        solana_tx TEXT,
        ai_summary TEXT,
        ai_category TEXT,
        created_at TEXT NOT NULL,
        opened_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_drops_sender_created ON drops(sender_wallet, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_drops_recipient_created ON drops(recipient_wallet, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_drops_expires_at ON drops(expires_at);

      CREATE TABLE IF NOT EXISTS wallet_challenges (
        nonce TEXT PRIMARY KEY,
        wallet_address TEXT NOT NULL,
        challenge TEXT NOT NULL,
        ip_hash TEXT,
        expires_at TEXT NOT NULL,
        consumed_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_wallet_challenges_ip_created ON wallet_challenges(ip_hash, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_wallet_challenges_wallet_created ON wallet_challenges(wallet_address, created_at DESC);

      CREATE TABLE IF NOT EXISTS revoked_sessions (
        jti TEXT PRIMARY KEY,
        wallet_address TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        revoked_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_revoked_sessions_expires_at ON revoked_sessions(expires_at);

      CREATE TABLE IF NOT EXISTS security_events (
        id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        wallet_address TEXT,
        drop_id TEXT,
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_security_events_drop_id ON security_events(drop_id, created_at DESC);
    `);
  }

  async createDrop(drop: Parameters<DropStore['createDrop']>[0]): Promise<Drop> {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const record = {
      id,
      ai_summary: null,
      ai_category: null,
      solana_tx: null,
      opened_at: null,
      ...drop,
      created_at: createdAt,
    };
    const columns = ['id', ...DROP_COLUMNS, 'created_at'] as const;
    this.db.prepare(`INSERT INTO drops (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`)
      .run(...columns.map((column) => record[column as keyof typeof record] ?? null));
    return rowToDrop(record);
  }

  async getDrop(id: string): Promise<Drop | null> {
    const row = this.db.prepare('SELECT * FROM drops WHERE id = ?').get(id);
    return row ? rowToDrop(row) : null;
  }

  async updateDrop(id: string, patch: Partial<Drop>): Promise<Drop> {
    const entries = Object.entries(patch).filter(([column]) => (DROP_COLUMNS as readonly string[]).includes(column));
    if (entries.length) {
      this.db.prepare(`UPDATE drops SET ${entries.map(([column]) => `${column} = ?`).join(', ')} WHERE id = ?`)
        .run(...entries.map(([, value]) => value ?? null), id);
    }
    const drop = await this.getDrop(id);
    if (!drop) throw new Error('Drop not found');
    return drop;
  }

  async deleteDrop(id: string): Promise<void> {
    this.db.prepare('DELETE FROM drops WHERE id = ?').run(id);
  }

  async listDrops(column: 'sender_wallet' | 'recipient_wallet', walletAddress: string): Promise<Drop[]> {
    const rows = this.db.prepare(`SELECT * FROM drops WHERE ${column} = ? ORDER BY created_at DESC`).all(walletAddress);
    return rows.map(rowToDrop);
  }

  async listExpiredDrops(beforeIso: string, limit: number, contentTypes?: Drop['content_type'][]): Promise<Drop[]> {
    const cutoff = Date.parse(beforeIso);
    const typeFilter = contentTypes?.length ? ` AND content_type IN (${contentTypes.map(() => '?').join(',')})` : '';
    const typeParams = contentTypes ?? [];
    const normalizedRows = this.db.prepare(`SELECT * FROM drops
      WHERE expires_at IS NOT NULL
        AND julianday(expires_at) IS NOT NULL
        AND julianday(expires_at) <= julianday(?)${typeFilter}
      ORDER BY julianday(expires_at) ASC
      LIMIT ?`).all(beforeIso, ...typeParams, limit).map(rowToDrop);

    const legacyRows: Drop[] = [];
    const legacyQuery = this.db.prepare(`SELECT * FROM drops
      WHERE expires_at IS NOT NULL
        AND julianday(expires_at) IS NULL${typeFilter}`);
    for (const row of legacyQuery.iterate(...typeParams)) {
      const drop = rowToDrop(row);
      const expiresAt = Date.parse(drop.expires_at ?? '');
      if (!Number.isFinite(expiresAt) || expiresAt > cutoff) continue;
      legacyRows.push(drop);
      if (legacyRows.length >= limit) break;
    }

    return [...normalizedRows, ...legacyRows]
      .sort((left, right) => Date.parse(left.expires_at ?? '') - Date.parse(right.expires_at ?? ''))
      .slice(0, limit);
  }

  async deleteExpiredChallenges(beforeIso: string): Promise<void> {
    this.db.prepare('DELETE FROM wallet_challenges WHERE expires_at < ?').run(beforeIso);
  }

  async countChallenges(ipHash: string, sinceIso: string): Promise<number> {
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM wallet_challenges WHERE ip_hash = ? AND created_at >= ?').get(ipHash, sinceIso) as { count: number };
    return row.count;
  }

  async createChallenge(challenge: WalletChallenge): Promise<void> {
    this.db.prepare(`INSERT INTO wallet_challenges (nonce, wallet_address, challenge, ip_hash, expires_at, consumed_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      challenge.nonce,
      challenge.wallet_address,
      challenge.challenge,
      challenge.ip_hash,
      challenge.expires_at,
      challenge.consumed_at ?? null,
      challenge.created_at ?? new Date().toISOString(),
    );
  }

  async getChallenge(nonce: string, walletAddress: string): Promise<WalletChallenge | null> {
    const row = this.db.prepare('SELECT * FROM wallet_challenges WHERE nonce = ? AND wallet_address = ?').get(nonce, walletAddress);
    return (row as WalletChallenge | undefined) ?? null;
  }

  async consumeChallenge(nonce: string): Promise<boolean> {
    const result = this.db.prepare('UPDATE wallet_challenges SET consumed_at = ? WHERE nonce = ? AND consumed_at IS NULL')
      .run(new Date().toISOString(), nonce);
    return result.changes === 1;
  }

  async revokeSession(jti: string, walletAddress: string, expiresAt: string): Promise<void> {
    this.db.prepare('DELETE FROM revoked_sessions WHERE expires_at < ?').run(new Date().toISOString());
    this.db.prepare('INSERT OR IGNORE INTO revoked_sessions (jti, wallet_address, expires_at, revoked_at) VALUES (?, ?, ?, ?)')
      .run(jti, walletAddress, expiresAt, new Date().toISOString());
  }

  async isSessionRevoked(jti: string): Promise<boolean> {
    return Boolean(this.db.prepare('SELECT jti FROM revoked_sessions WHERE jti = ?').get(jti));
  }

  async logSecurityEvent(params: Parameters<DropStore['logSecurityEvent']>[0]): Promise<void> {
    try {
      this.db.prepare('INSERT INTO security_events (id, event_type, wallet_address, drop_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(randomUUID(), params.eventType, params.walletAddress ?? null, params.dropId ?? null, JSON.stringify(params.metadata ?? {}), new Date().toISOString());
    } catch (error) {
      console.error('security event insert failed', error);
    }
  }
}
