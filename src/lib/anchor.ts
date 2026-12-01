/**
 * anchor.ts — Te Lo Share on-chain proof recording.
 *
 * TODO: run `anchor build` from the repo root to generate the real IDL at
 *   target/idl/proof_drop.json
 * then copy it to src/idl/proof_drop.json and replace the placeholder below.
 *
 * The PROGRAM_ID constant must be updated after `anchor deploy` returns the
 * deployed program address on devnet.
 */

import {
  AnchorProvider,
  Program,
  web3,
  type Idl,
} from '@coral-xyz/anchor';
import type { AnchorWallet } from '@solana/wallet-adapter-react';
import type { Connection } from '@solana/web3.js';
import { PublicKey, SystemProgram } from '@solana/web3.js';

// Read program ID from env — set VITE_PROOFDROP_PROGRAM_ID after `anchor deploy`.
// Falls back to placeholder; proof calls will fail gracefully (caught by callers).
const PLACEHOLDER_PROGRAM_ID = 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS';
const configuredProgramId = import.meta.env.VITE_PROOFDROP_PROGRAM_ID;
const PROGRAM_ID = new PublicKey(configuredProgramId || PLACEHOLDER_PROGRAM_ID);

export function isProofConfigured(): boolean {
  return Boolean(configuredProgramId);
}

// Placeholder IDL — replace with the real generated IDL after `anchor build`
import rawIdl from '../idl/proof_drop.json';

/** Maps the string access mode to the on-chain u8 value. */
function accessModeToU8(mode: 'public' | 'wallet' | 'email'): number {
  const map: Record<'public' | 'wallet' | 'email', number> = {
    public: 0,
    wallet: 1,
    email: 2,
  };
  return map[mode];
}

/** Converts a 64-character hex string to a Uint8Array of length 32. */
function hexToBytes(hex: string): number[] {
  if (hex.length !== 64) {
    throw new Error(`Expected 64-char hex string, got ${hex.length}`);
  }
  const result: number[] = [];
  for (let i = 0; i < 64; i += 2) {
    result.push(parseInt(hex.slice(i, i + 2), 16));
  }
  return result;
}

/** Encodes a UUID string (36 chars) as a fixed [u8; 36] byte array. */
function dropIdToBytes(dropId: string): number[] {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(dropId);
  if (bytes.length !== 36) {
    throw new Error(`drop_id must be 36 bytes (UUID), got ${bytes.length}`);
  }
  return Array.from(bytes);
}

export interface MarkOpenedParams {
  dropId: string;
  connection: Connection;
  wallet: AnchorWallet;
}

/**
 * Marks a wallet-gated drop as opened on-chain.
 * The signer must be the recipient. Throws if program is not deployed.
 * Caller must wrap in try/catch — failure must not block content display.
 */
export async function markOpenedOnChain(params: MarkOpenedParams): Promise<string> {
  const { dropId, connection, wallet } = params;

  const provider = new AnchorProvider(connection, wallet, {
    commitment: 'confirmed',
    preflightCommitment: 'confirmed',
  });

  const program = new Program(
    { ...rawIdl, address: PROGRAM_ID.toBase58() } as unknown as Idl,
    provider
  );

  const [dropAccountPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('drop'), Buffer.from(dropId)],
    PROGRAM_ID
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const txSig = await (program.methods as any)
    .markOpened(dropId)
    .accounts({
      dropAccount: dropAccountPda,
      signer: wallet.publicKey,
    })
    .rpc();

  return txSig as string;
}

export interface RecordProofParams {
  dropId: string;
  contentHash: string;       // hex string (64 chars / 32 bytes)
  accessMode: 'public' | 'wallet' | 'email';
  recipientWallet?: string;  // base58 pubkey; undefined → use SystemProgram.programId
  connection: Connection;
  wallet: AnchorWallet;
}

/**
 * Records an on-chain proof for a Te Lo Share entry.
 *
 * Derives the DropAccount PDA using seeds ["drop", drop_id_bytes],
 * then calls the `create_drop` instruction on the proof_drop program.
 *
 * Returns the transaction signature string.
 *
 * NOTE: This will throw if the program is not yet deployed. The caller in
 * CreateDrop.tsx wraps this in try/catch and falls back gracefully.
 */
export async function recordProof(params: RecordProofParams): Promise<string> {
  const { dropId, contentHash, accessMode, recipientWallet, connection, wallet } = params;

  const provider = new AnchorProvider(connection, wallet, {
    commitment: 'confirmed',
    preflightCommitment: 'confirmed',
  });

  // Cast to Idl — the placeholder JSON matches the Anchor IDL shape
  const program = new Program(
    { ...rawIdl, address: PROGRAM_ID.toBase58() } as unknown as Idl,
    provider
  );

  const dropIdBytes = dropIdToBytes(dropId);
  const contentHashBytes = hexToBytes(contentHash);
  const accessModeU8 = accessModeToU8(accessMode);

  const recipient = recipientWallet
    ? new PublicKey(recipientWallet)
    : SystemProgram.programId;

  // Derive PDA: seeds = ["drop", drop_id_bytes]
  const [dropAccountPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('drop'), Buffer.from(dropIdBytes)],
    PROGRAM_ID
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const txSig = await (program.methods as any)
    .createDrop(dropId, contentHashBytes, accessModeU8, recipient)
    .accounts({
      dropAccount: dropAccountPda,
      sender: wallet.publicKey,
      systemProgram: web3.SystemProgram.programId,
    })
    .rpc();

  return txSig as string;
}
