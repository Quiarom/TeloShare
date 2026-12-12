import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, normalize } from 'node:path';
import { apiError, withErrorHandling } from '../http';
import type { ObjectStore, UploadTarget } from './types';

type FileAction = 'upload' | 'download';

interface FileTokenPayload {
  action: FileAction;
  path: string;
  exp: number;
}

function storageRoot(): string {
  return process.env.FILE_STORAGE_ROOT?.trim() || join(homedir(), '.teloshare', 'objects');
}

function secret(): string {
  const value = process.env.WALLET_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('WALLET_SESSION_SECRET must be at least 32 characters');
  return value;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function signPayload(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

function createToken(path: string, action: FileAction, expiresInSeconds: number): string {
  const payload: FileTokenPayload = { action, path, exp: Date.now() + expiresInSeconds * 1000 };
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${signPayload(encoded)}`;
}

function verifyToken(token: string, action: FileAction): FileTokenPayload | null {
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  const expected = Buffer.from(signPayload(encoded));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString()) as FileTokenPayload;
    if (payload.action !== action || payload.exp <= Date.now() || !payload.path) return null;
    return payload;
  } catch {
    return null;
  }
}

function safeObjectPath(path: string): string {
  const root = storageRoot();
  const resolved = normalize(join(root, path));
  if (!resolved.startsWith(normalize(root + '/'))) throw new Error('Invalid object path');
  return resolved;
}

export const FILESYSTEM_UPLOAD_URL_TTL_SECONDS = 15 * 60;

export class FilesystemObjectStore implements ObjectStore {
  readonly uploadUrlTtlSeconds = FILESYSTEM_UPLOAD_URL_TTL_SECONDS;

  async createUploadTarget(path: string, baseUrl = ''): Promise<UploadTarget> {
    const token = createToken(path, 'upload', this.uploadUrlTtlSeconds);
    return { path, token, signedUrl: `${baseUrl}/api/files/upload/${token}` };
  }

  async createDownloadUrl(path: string, expiresInSeconds: number, baseUrl = ''): Promise<string | null> {
    const token = createToken(path, 'download', expiresInSeconds);
    return `${baseUrl}/api/files/download/${token}`;
  }

  async deleteObject(path: string): Promise<void> {
    await unlink(safeObjectPath(path)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

function tokenFromUrl(request: Request, action: FileAction): string | null {
  const match = new URL(request.url).pathname.match(new RegExp(`^/api/files/${action}/([^/]+)$`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function isValidUploadToken(token: string | null): boolean {
  if (!token) return false;
  try {
    return verifyToken(token, 'upload') !== null;
  } catch {
    return false;
  }
}

export async function handleFileUpload(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const token = tokenFromUrl(request, 'upload');
    const payload = token ? verifyToken(token, 'upload') : null;
    if (!payload) return apiError('Invalid or expired upload URL', 401);

    const form = await request.formData();
    const file = Array.from(form.values()).find((value) => value instanceof File) as File | undefined;
    if (!file) return apiError('File is required', 400);
    const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const isEncryptedEnvelope = header.length === 4 && header[0] === 84 && header[1] === 83 && header[2] === 69 && header[3] === 49;
    const maxStoredSize = 50 * 1024 * 1024 + (isEncryptedEnvelope ? 32 : 0);
    if (file.size > maxStoredSize) return apiError('File exceeds the 50 MB limit', 400);

    const destination = safeObjectPath(payload.path);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, Buffer.from(await file.arrayBuffer()));
    return Response.json({ uploaded: true }, { status: 201 });
  });
}

export async function handleFileDownload(request: Request): Promise<Response> {
  return withErrorHandling(async () => {
    const token = tokenFromUrl(request, 'download');
    const payload = token ? verifyToken(token, 'download') : null;
    if (!payload) return apiError('Invalid or expired download URL', 401);

    try {
      const bytes = await readFile(safeObjectPath(payload.path));
      const fileName = payload.path.split('/').pop() ?? 'download';
      return new Response(bytes, {
        headers: {
          'content-type': 'application/octet-stream',
          'content-disposition': `attachment; filename="${fileName.replace(/"/g, '_')}"`,
          'cache-control': 'private, no-store',
        },
      });
    } catch {
      return apiError('File not found', 404);
    }
  });
}
