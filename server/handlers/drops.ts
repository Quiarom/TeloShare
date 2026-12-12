import { getDropStore, getObjectStore } from '../backends';
import { logSecurityEvent } from '../db';
import { apiError, json, methodNotAllowed, readJson, withErrorHandling } from '../http';
import { authenticatedWallet, isValidSolanaAddress, requireWallet } from '../security';
import {
  MAX_FILE_SIZE,
  MAX_TEXT_LENGTH,
  MAX_ENCRYPTED_TEXT_LENGTH,
  canOpenDrop,
  canReadDrop,
  extractDropId,
  fetchDropById,
  isDropExpired,
  sanitizeFileName,
  validateHexHash,
  validateSolanaTx,
} from '../dropService';
import type { CreateDropRequest } from '../../shared/dropTypes';

function stringValue(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function normalizeCreateRequest(body: Record<string, unknown>): CreateDropRequest | null {
  const title = stringValue(body.title);
  const contentType = stringValue(body.content_type);
  const accessMode = stringValue(body.access_mode);
  const contentHash = stringValue(body.content_hash);
  if (!title || !contentType || !accessMode || !contentHash) return null;
  return {
    title,
    description: stringValue(body.description),
    content_type: contentType as CreateDropRequest['content_type'],
    access_mode: accessMode as CreateDropRequest['access_mode'],
    recipient_wallet: stringValue(body.recipient_wallet),
    recipient_email: stringValue(body.recipient_email),
    content_hash: contentHash,
    text_content: stringValue(body.text_content),
    file_name: stringValue(body.file_name),
    file_size: typeof body.file_size === 'number' ? body.file_size : null,
    expires_at: stringValue(body.expires_at),
  };
}

function validateCreateRequest(input: CreateDropRequest): string | null {
  if (!['text', 'image', 'file'].includes(input.content_type)) return 'Invalid content_type';
  if (!['public', 'wallet', 'email'].includes(input.access_mode)) return 'Invalid access_mode';
  if (input.access_mode === 'email') return 'Email-gated drops are disabled until email authentication is implemented';
  if (input.title.length > 160) return 'Title is too long';
  if ((input.description?.length ?? 0) > 1000) return 'Description is too long';
  if (!validateHexHash(input.content_hash)) return 'content_hash must be a SHA-256 hex digest';

  if (input.access_mode === 'wallet') {
    if (!input.recipient_wallet || !isValidSolanaAddress(input.recipient_wallet)) {
      return 'A valid recipient_wallet is required for wallet-gated drops';
    }
  }

  if (input.content_type === 'text') {
    if (!input.text_content?.trim()) return 'text_content is required for text drops';
    const textLimit = input.text_content.startsWith('TSE1.') ? MAX_ENCRYPTED_TEXT_LENGTH : MAX_TEXT_LENGTH;
    if (input.text_content.length > textLimit) return 'Text content is too large';
  } else {
    if (!input.file_name) return 'file_name is required for file drops';
    if (!input.file_size || input.file_size <= 0) return 'file_size is required for file drops';
    if (input.file_size > MAX_FILE_SIZE) return 'File exceeds the 50 MB limit';
  }

  if (input.expires_at) {
    const expiry = new Date(input.expires_at).getTime();
    if (!Number.isFinite(expiry)) return 'Invalid expires_at';
    if (expiry <= Date.now()) return 'expires_at must be in the future';
  }

  return null;
}

export async function handleCreateDrop(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const auth = await requireWallet(request);
    if ('response' in auth) return auth.response;
    const senderWallet = auth.wallet;

    const body = await readJson(request);
    if (!body) return apiError('Invalid JSON body', 400);
    const input = normalizeCreateRequest(body);
    if (!input) return apiError('Missing required drop fields', 400);
    const validationError = validateCreateRequest(input);
    if (validationError) return apiError(validationError, 400);

    const store = getDropStore();
    const objectStore = getObjectStore();
    let drop = await store.createDrop({
      title: input.title.trim(),
      description: input.description ?? null,
      content_type: input.content_type,
      access_mode: input.access_mode,
      sender_wallet: senderWallet,
      recipient_wallet: input.access_mode === 'wallet' ? input.recipient_wallet ?? null : null,
      recipient_email: null,
      content_hash: input.content_hash,
      text_content: input.content_type === 'text' ? input.text_content ?? null : null,
      storage_path: null,
      file_name: input.content_type === 'text' ? null : sanitizeFileName(input.file_name ?? 'file'),
      file_size: input.content_type === 'text' ? null : input.file_size ?? null,
      status: 'active',
      expires_at: input.expires_at ? new Date(input.expires_at).toISOString() : null,
    });

    let upload;
    if (input.content_type !== 'text') {
      const safeName = sanitizeFileName(input.file_name ?? 'file');
      const storagePath = `${senderWallet}/${drop.id}/${safeName}`;
      let signedUpload;
      try {
        signedUpload = await objectStore.createUploadTarget(storagePath, new URL(request.url).origin);
      } catch (error) {
        await store.deleteDrop(drop.id);
        throw error;
      }

      try {
        drop = await store.updateDrop(drop.id, { storage_path: storagePath });
      } catch (error) {
        await store.deleteDrop(drop.id);
        throw error;
      }

      upload = signedUpload;
    }

    await logSecurityEvent({
      eventType: 'share_created',
      walletAddress: senderWallet,
      dropId: drop.id,
      metadata: { accessMode: drop.access_mode, contentType: drop.content_type },
    });

    return json({ drop, upload }, 201);
  });
}

export async function handleGetDrop(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const dropId = extractDropId(request);
    if (!dropId) return apiError('Invalid drop id', 400);

    const walletAddress = await authenticatedWallet(request);
    const drop = await fetchDropById(dropId);
    if (!drop || !canReadDrop(drop, walletAddress)) {
      await logSecurityEvent({
        eventType: 'access_denied',
        walletAddress,
        dropId,
        metadata: { operation: 'read' },
      });
      return apiError('Drop not found', 404);
    }

    let fileUrl: string | undefined;
    if (drop.storage_path && drop.content_type !== 'text' && !isDropExpired(drop)) {
      fileUrl = await getObjectStore().createDownloadUrl(drop.storage_path, 15 * 60, new URL(request.url).origin) ?? undefined;
    }

    await logSecurityEvent({ eventType: 'share_read', walletAddress, dropId });
    return json({ drop, fileUrl });
  });
}

export async function handleDeleteDrop(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const auth = await requireWallet(request);
    if ('response' in auth) return auth.response;

    const dropId = extractDropId(request);
    if (!dropId) return apiError('Invalid drop id', 400);
    const drop = await fetchDropById(dropId);
    if (!drop) return apiError('Drop not found', 404);
    if (drop.sender_wallet !== auth.wallet) return apiError('Drop not found', 404);

    if (drop.storage_path) {
      await getObjectStore().deleteObject(drop.storage_path);
    }

    await getDropStore().deleteDrop(drop.id);
    await logSecurityEvent({ eventType: 'share_deleted', walletAddress: auth.wallet, dropId });
    return json({ deleted: true });
  });
}

export async function handleDropResource(request: Request): Promise<Response> {
  if (request.method === 'GET') return handleGetDrop(request);
  if (request.method === 'DELETE') return handleDeleteDrop(request);
  return methodNotAllowed();
}

async function listDrops(request: Request, column: 'sender_wallet' | 'recipient_wallet'): Promise<Response> {
  return withErrorHandling(async () => {
    const auth = await requireWallet(request);
    if ('response' in auth) return auth.response;

    const drops = await getDropStore().listDrops(column, auth.wallet);
    return json({ drops });
  });
}

export async function handleMyDrops(request: Request): Promise<Response> {
  return listDrops(request, 'sender_wallet');
}

export async function handleInboxDrops(request: Request): Promise<Response> {
  return listDrops(request, 'recipient_wallet');
}

export async function handleOpenDrop(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const auth = await requireWallet(request);
    if ('response' in auth) return auth.response;

    const dropId = extractDropId(request);
    if (!dropId) return apiError('Invalid drop id', 400);
    const drop = await fetchDropById(dropId);
    if (!drop) return apiError('Drop not found', 404);
    if (!canOpenDrop(drop, auth.wallet)) return apiError('Only the recipient can mark this drop as opened', 403);

    if (drop.status !== 'opened') {
      const updated = await getDropStore().updateDrop(drop.id, { status: 'opened', opened_at: new Date().toISOString() });
      await logSecurityEvent({ eventType: 'share_opened', walletAddress: auth.wallet, dropId });
      return json({ drop: updated });
    }

    return json({ drop });
  });
}

export async function handleUpdateSolanaTx(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const auth = await requireWallet(request);
    if ('response' in auth) return auth.response;

    const dropId = extractDropId(request);
    if (!dropId) return apiError('Invalid drop id', 400);
    const body = await readJson(request);
    const solanaTx = typeof body?.solanaTx === 'string' ? body.solanaTx.trim() : '';
    if (!validateSolanaTx(solanaTx)) return apiError('Valid solanaTx is required', 400);

    const drop = await fetchDropById(dropId);
    if (!drop) return apiError('Drop not found', 404);
    if (drop.sender_wallet !== auth.wallet) return apiError('Only the sender can update proof metadata', 403);

    const updated = await getDropStore().updateDrop(drop.id, { solana_tx: solanaTx });
    await logSecurityEvent({ eventType: 'proof_updated', walletAddress: auth.wallet, dropId });
    return json({ drop: updated });
  });
}
