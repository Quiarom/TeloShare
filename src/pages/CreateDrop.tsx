import { useState, useCallback, useRef } from 'react';
import { useWallet, useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import {
  FileText,
  Upload,
  X,
  Hash,
  Copy,
  Check,
  Loader2,
  Link2,
  Shield,
  AlertCircle,
  Image,
  File,
  Lock,
  Mail,
  ExternalLink,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { computeSHA256, formatFileSize } from '@/lib/hash';
import { createDrop, computeExpiresAt, uploadDropFile, updateDropStoragePath, updateDropSolanaTx } from '@/lib/drops';
import { recordProof } from '@/lib/anchor';
import type { Drop } from '@/lib/supabaseClient';

type DropMode = 'text' | 'file';
type AccessMode = 'public' | 'wallet' | 'email';
type ExpirationOption = 'never' | '24h' | '7d';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const BLOCKED_EXTENSIONS = [
  'exe', 'bat', 'cmd', 'sh', 'php', 'jar', 'msi', 'dll', 'scr', 'com', 'ps1',
];

function isValidSolanaPubkey(value: string): boolean {
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

const CreateDrop = () => {
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const anchorWallet = useAnchorWallet();
  const { setVisible } = useWalletModal();

  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<DropMode>('text');
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [accessMode, setAccessMode] = useState<AccessMode>('wallet');
  const [recipientValue, setRecipientValue] = useState('');
  const [expiration, setExpiration] = useState<ExpirationOption>('never');

  const [isHashing, setIsHashing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hashPreview, setHashPreview] = useState<string | null>(null);
  const [createdDrop, setCreatedDrop] = useState<Drop | null>(null);
  const [proofTx, setProofTx] = useState<string | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasContent = mode === 'text' ? textContent.trim().length > 0 : file !== null;

  const handleFileSelect = useCallback((selectedFile: File) => {
    setError(null);
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`El archivo es demasiado grande. El tamaño máximo es ${formatFileSize(MAX_FILE_SIZE)}.`);
      return;
    }
    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (BLOCKED_EXTENSIONS.includes(ext)) {
      setError(`Tipo de archivo no permitido (.${ext}). Los ejecutables no están habilitados.`);
      return;
    }
    setFile(selectedFile);
    setHashPreview(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFileSelect(droppedFile);
    },
    [handleFileSelect]
  );

  const handlePreviewHash = useCallback(async () => {
    if (!hasContent) return;
    setIsHashing(true);
    try {
      const content = mode === 'text' ? textContent : file!;
      const hash = await computeSHA256(content);
      setHashPreview(hash);
    } catch {
      setError('No se pudo calcular la huella.');
    } finally {
      setIsHashing(false);
    }
  }, [mode, textContent, file, hasContent]);

  const handleSubmit = useCallback(async () => {
    if (!connected || !publicKey || !hasContent) return;

    if (accessMode === 'wallet') {
      if (!recipientValue.trim()) {
        setError('Ingresá la dirección de la wallet destinataria.');
        return;
      }
      if (!isValidSolanaPubkey(recipientValue.trim())) {
        setError('La dirección de wallet no es válida.');
        return;
      }
    }
    if (accessMode === 'email' && !recipientValue.trim()) {
      setError('Ingresá el correo electrónico del destinatario.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const content = mode === 'text' ? textContent : file!;
      const hash = await computeSHA256(content);
      const senderWallet = publicKey.toBase58();

      let contentType: Drop['content_type'] = 'text';
      if (mode === 'file' && file) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
        contentType = imageExts.includes(ext) ? 'image' : 'file';
      }

      const dropTitle = title.trim() || (mode === 'text'
        ? textContent.slice(0, 60).trim() + (textContent.length > 60 ? '...' : '')
        : file?.name || 'Sin título');

      const drop = await createDrop({
        title: dropTitle,
        content_type: contentType,
        access_mode: accessMode,
        sender_wallet: senderWallet,
        recipient_wallet: accessMode === 'wallet' ? recipientValue.trim() : undefined,
        recipient_email: accessMode === 'email' ? recipientValue.trim() : undefined,
        content_hash: hash,
        text_content: mode === 'text' ? textContent : undefined,
        file_name: mode === 'file' && file ? file.name : undefined,
        file_size: mode === 'file' && file ? file.size : undefined,
        expires_at: computeExpiresAt(expiration),
      });

      if (mode === 'file' && file) {
        try {
          const storagePath = await uploadDropFile(file, senderWallet, drop.id);
          await updateDropStoragePath(drop.id, storagePath, senderWallet);
          drop.storage_path = storagePath;
        } catch (uploadErr) {
          console.error('File upload failed:', uploadErr);
          setError(
            `Share creado, pero falló la subida del archivo: ${
              uploadErr instanceof Error ? uploadErr.message : 'Error desconocido'
            }.`
          );
          setCreatedDrop(drop);
          return;
        }
      }

      setCreatedDrop(drop);

      if (anchorWallet) {
        try {
          const txSig = await recordProof({
            dropId: drop.id,
            contentHash: drop.content_hash,
            accessMode,
            recipientWallet: accessMode === 'wallet' ? recipientValue.trim() : undefined,
            connection,
            wallet: anchorWallet,
          });
          await updateDropSolanaTx(drop.id, txSig, senderWallet);
          drop.solana_tx = txSig;
          setProofTx(txSig);
        } catch (proofErr) {
          console.warn('On-chain proof failed:', proofErr);
          setProofError(
            proofErr instanceof Error ? proofErr.message : 'Prueba en Solana no disponible'
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo crear el share. Intentá de nuevo.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [connected, publicKey, anchorWallet, connection, hasContent, mode, textContent, file, title, accessMode, recipientValue, expiration]);

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  const handleReset = () => {
    setTitle('');
    setTextContent('');
    setFile(null);
    setHashPreview(null);
    setCreatedDrop(null);
    setProofTx(null);
    setProofError(null);
    setError(null);
    setRecipientValue('');
    setAccessMode('wallet');
    setExpiration('never');
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext))
      return <Image className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (createdDrop) {
    const shareUrl = `${window.location.origin}/drop/${createdDrop.id}`;

    return (
      <Layout>
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="animate-slide-up">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10">
              <Check className="h-6 w-6 text-accent" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-foreground">
              Listo.
            </h1>
            <p className="mt-2 text-base text-muted-foreground">
              Copiá el link y compartilo.
            </p>
          </div>

          <div className="animate-slide-up mt-8 space-y-6" style={{ animationDelay: '0.1s' }}>
            {/* Share URL */}
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Link del share
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 overflow-hidden rounded-lg border border-border bg-secondary/40 px-4 py-3 font-mono text-sm text-foreground">
                  <span className="block truncate">{shareUrl}</span>
                </div>
                <button
                  onClick={() => handleCopy(shareUrl)}
                  aria-label="Copiar link"
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="border-t border-border/40" />

            {/* Metadata */}
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Remitente</dt>
                <dd className="mt-1 font-mono text-sm text-foreground">
                  {createdDrop.sender_wallet.slice(0, 8)}...{createdDrop.sender_wallet.slice(-6)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Creado</dt>
                <dd className="mt-1 text-sm text-foreground">
                  {new Date(createdDrop.created_at).toLocaleString()}
                </dd>
              </div>
            </dl>

            {/* Content hash */}
            <div>
              <p className="text-sm text-muted-foreground">Huella del contenido</p>
              <p className="mt-2 break-all rounded-lg border border-border bg-secondary/30 px-3 py-2.5 font-mono text-sm text-primary">
                {createdDrop.content_hash}
              </p>
            </div>

            {/* Access restriction notice */}
            {createdDrop.access_mode !== 'public' && (
              <div className="flex items-start gap-3 rounded-lg border border-border bg-secondary/20 px-4 py-3">
                {createdDrop.access_mode === 'wallet'
                  ? <Lock className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />
                  : <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />}
                <p className="text-sm text-muted-foreground">
                  {createdDrop.access_mode === 'wallet'
                    ? `Bloqueado para la wallet: ${createdDrop.recipient_wallet?.slice(0, 8)}...${createdDrop.recipient_wallet?.slice(-6)}`
                    : `Bloqueado para el correo: ${createdDrop.recipient_email}`}
                </p>
              </div>
            )}

            {/* Solana proof status */}
            {proofTx ? (
              <div className="flex items-start gap-3 rounded-lg border border-accent/20 bg-accent/5 px-4 py-3">
                <Shield className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent" />
                <p className="text-sm text-accent">
                  Prueba registrada en Solana.{' '}
                  <a
                    href={`https://explorer.solana.com/tx/${proofTx}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline hover:opacity-80"
                  >
                    Ver en explorador
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground/60">
                {proofError
                  ? 'Prueba en Solana no disponible. El share está activo.'
                  : 'El contenido no se guarda en la blockchain — solo la huella.'}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => handleCopy(shareUrl)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Link2 className="h-4 w-4" />
              {copied ? '¡Copiado!' : 'Copiar link'}
            </button>
            <button
              onClick={handleReset}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-base font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              Crear otro share
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  // ── Main form ───────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">

        {/* Header */}
        <div className="mb-10">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Crear share
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Manda código, notas, imágenes o archivos a una wallet. También podés dejarlo público si solo necesitás un link rápido.
          </p>
        </div>

        <div className="space-y-8">
          {/* Título */}
          <div>
            <label htmlFor="drop-title" className="mb-2 block text-sm font-medium text-foreground">
              Título <span className="font-normal text-muted-foreground">(opcional)</span>
            </label>
            <input
              id="drop-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Entrega final del proyecto"
              className="w-full rounded-lg border border-border bg-card/60 px-4 py-3 text-base text-foreground placeholder:text-muted-foreground/50 transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Tipo de contenido */}
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Tipo de contenido</p>
            <div className="flex rounded-lg border border-border bg-card/50 p-1">
              <button
                onClick={() => { setMode('text'); setFile(null); setHashPreview(null); setError(null); }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === 'text' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <FileText className="h-4 w-4" />
                Texto
              </button>
              <button
                onClick={() => { setMode('file'); setTextContent(''); setHashPreview(null); setError(null); }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === 'file' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Upload className="h-4 w-4" />
                Archivo
              </button>
            </div>
          </div>

          {/* Contenido */}
          {mode === 'text' ? (
            <div>
              <label htmlFor="drop-content" className="mb-2 block text-sm font-medium text-foreground">
                Contenido
              </label>
              <textarea
                id="drop-content"
                value={textContent}
                onChange={(e) => { setTextContent(e.target.value); setHashPreview(null); setError(null); }}
                placeholder="Pegá tu texto, código o nota acá..."
                rows={10}
                className="w-full resize-none rounded-lg border border-border bg-card/60 px-4 py-3 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/50 transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm text-muted-foreground/60">
                  {textContent.length.toLocaleString()} caracteres
                </span>
                {hasContent && (
                  <button
                    onClick={handlePreviewHash}
                    disabled={isHashing}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {isHashing
                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      : <Hash className="h-3.5 w-3.5" />}
                    Ver huella
                  </button>
                )}
              </div>
              {hashPreview && (
                <div className="mt-3 rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
                  <p className="mb-1 text-sm text-muted-foreground">Huella SHA-256</p>
                  <p className="break-all font-mono text-sm text-primary/80">{hashPreview}</p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">Archivo</p>
              {file ? (
                <div className="rounded-lg border border-border bg-card/60 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {getFileIcon(file.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                      <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                    </div>
                    <button
                      onClick={() => { setFile(null); setHashPreview(null); }}
                      aria-label="Quitar archivo"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-colors ${
                    dragActive
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border hover:border-border/80 hover:bg-card/30'
                  }`}
                >
                  <Upload className="mx-auto h-8 w-8 text-muted-foreground/40" />
                  <p className="mt-3 text-base text-muted-foreground">
                    <span className="font-medium text-foreground">Hacé clic para subir</span> o arrastrá un archivo
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground/60">
                    Cualquier formato hasta 50 MB — sin ejecutables
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                    className="hidden"
                    aria-label="Subir archivo"
                  />
                </div>
              )}
            </div>
          )}

          {/* Control de acceso */}
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">¿Quién puede abrirlo?</p>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card/50 p-1">
              {([
                { id: 'wallet' as AccessMode, label: 'Solo con wallet', Icon: Lock },
                { id: 'public' as AccessMode, label: 'Link público', Icon: ExternalLink },
                { id: 'email' as AccessMode, label: 'Solo con email', Icon: Mail },
              ]).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => { setAccessMode(id); setRecipientValue(''); }}
                  className={`flex flex-col items-center gap-1.5 rounded-md px-2 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    accessMode === id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-center text-xs leading-tight">{label}</span>
                </button>
              ))}
            </div>

            {accessMode === 'wallet' && (
              <div className="mt-3">
                <label htmlFor="recipient-wallet" className="mb-2 block text-sm text-muted-foreground">
                  Pegá la wallet que debería poder abrir este share
                </label>
                <input
                  id="recipient-wallet"
                  value={recipientValue}
                  onChange={(e) => setRecipientValue(e.target.value)}
                  placeholder="Ej. 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
                  className="w-full rounded-lg border border-border bg-card/60 px-4 py-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  aria-label="Dirección de wallet destinataria"
                />
              </div>
            )}

            {accessMode === 'email' && (
              <div className="mt-3">
                <label htmlFor="recipient-email" className="mb-2 block text-sm text-muted-foreground">
                  Correo electrónico del destinatario
                </label>
                <input
                  id="recipient-email"
                  value={recipientValue}
                  onChange={(e) => setRecipientValue(e.target.value)}
                  placeholder="destinatario@ejemplo.com"
                  type="email"
                  className="w-full rounded-lg border border-border bg-card/60 px-4 py-3 text-base text-foreground placeholder:text-muted-foreground/40 transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  aria-label="Correo electrónico del destinatario"
                />
              </div>
            )}
          </div>

          {/* Expiración */}
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Expiración</p>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card/50 p-1">
              {([
                { value: 'never' as ExpirationOption, label: 'Sin expiración' },
                { value: '24h' as ExpirationOption, label: '24 horas' },
                { value: '7d' as ExpirationOption, label: '7 días' },
              ]).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setExpiration(opt.value)}
                  className={`rounded-md px-3 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    expiration === opt.value ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Aviso MVP */}
          <p className="text-sm text-muted-foreground/60">
            No subas secretos de producción ni credenciales sensibles en este MVP.
          </p>

          {/* Submit */}
          {!connected ? (
            <button
              onClick={() => setVisible(true)}
              className="w-full rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              Conectar wallet para crear
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!hasContent || isSubmitting}
              className="w-full rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creando share...
                </span>
              ) : (
                'Crear share'
              )}
            </button>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CreateDrop;
