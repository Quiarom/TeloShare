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
  Info,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { computeSHA256, formatFileSize } from '@/lib/hash';
import { createDrop, computeExpiresAt, uploadDropFile, updateDropStoragePath, updateDropSolanaTx } from '@/lib/drops';
import { recordProof } from '@/lib/anchor';
import type { Drop } from '@/lib/supabaseClient';

type DropMode = 'text' | 'file';
type AccessMode = 'public' | 'wallet' | 'email';
type ExpirationOption = 'never' | '24h' | '7d';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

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

  // Form state
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<DropMode>('text');
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [accessMode, setAccessMode] = useState<AccessMode>('public');
  const [recipientValue, setRecipientValue] = useState('');
  const [expiration, setExpiration] = useState<ExpirationOption>('never');

  // UI state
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

  // ── File handling ──
  const handleFileSelect = useCallback((selectedFile: File) => {
    setError(null);
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`File too large. Maximum size is ${formatFileSize(MAX_FILE_SIZE)}.`);
      return;
    }
    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (BLOCKED_EXTENSIONS.includes(ext)) {
      setError(`Blocked file type (.${ext}). Executable files are not allowed.`);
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

  // ── Hash preview ──
  const handlePreviewHash = useCallback(async () => {
    if (!hasContent) return;
    setIsHashing(true);
    try {
      const content = mode === 'text' ? textContent : file!;
      const hash = await computeSHA256(content);
      setHashPreview(hash);
    } catch {
      setError('Failed to compute hash.');
    } finally {
      setIsHashing(false);
    }
  }, [mode, textContent, file, hasContent]);

  // ── Submit ──
  const handleSubmit = useCallback(async () => {
    if (!connected || !publicKey || !hasContent) return;

    // Validate recipient fields
    if (accessMode === 'wallet') {
      if (!recipientValue.trim()) {
        setError('Please enter the recipient wallet address.');
        return;
      }
      if (!isValidSolanaPubkey(recipientValue.trim())) {
        setError('Enter a valid Solana wallet address.');
        return;
      }
    }
    if (accessMode === 'email' && !recipientValue.trim()) {
      setError('Please enter the recipient email address.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const content = mode === 'text' ? textContent : file!;
      const hash = await computeSHA256(content);
      const senderWallet = publicKey.toBase58();

      // Determine content type for file mode
      let contentType: Drop['content_type'] = 'text';
      if (mode === 'file' && file) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
        contentType = imageExts.includes(ext) ? 'image' : 'file';
      }

      const dropTitle = title.trim() || (mode === 'text'
        ? textContent.slice(0, 60).trim() + (textContent.length > 60 ? '...' : '')
        : file?.name || 'Untitled Drop');

      // 1. Insert the drop record (storage_path is null initially for file drops)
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

      // 2. Upload file to Supabase Storage if file/image mode
      if (mode === 'file' && file) {
        try {
          const storagePath = await uploadDropFile(file, senderWallet, drop.id);
          await updateDropStoragePath(drop.id, storagePath, senderWallet);
          drop.storage_path = storagePath;
        } catch (uploadErr) {
          // Drop row exists but file upload failed — show warning but don't block
          console.error('File upload failed:', uploadErr);
          setError(
            `Drop created but file upload failed: ${
              uploadErr instanceof Error ? uploadErr.message : 'Unknown error'
            }. You can try again.`
          );
          setCreatedDrop(drop);
          return;
        }
      }

      setCreatedDrop(drop);

      // 3. Record proof on Solana (non-blocking fallback if Anchor not deployed)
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
          // Anchor not deployed or devnet error — drop still usable offchain
          console.warn('On-chain proof failed (program not deployed?):', proofErr);
          setProofError(
            proofErr instanceof Error ? proofErr.message : 'Anchor proof failed'
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create drop. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [connected, publicKey, anchorWallet, connection, hasContent, mode, textContent, file, title, accessMode, recipientValue, expiration]);

  // ── Copy ──
  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  // ── Reset ──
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
    setAccessMode('public');
    setExpiration('never');
  };

  // ── File icon helper ──
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext))
      return <Image className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  // ── Success screen ──
  if (createdDrop) {
    const shareUrl = `${window.location.origin}/drop/${createdDrop.id}`;

    return (
      <Layout>
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="animate-slide-up text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
              <Check className="h-8 w-8 text-accent" />
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              Drop created
            </h1>
            <p className="mt-2 text-muted-foreground">
              {proofTx
                ? 'Content stored and proof recorded on Solana devnet.'
                : `Content stored${createdDrop.storage_path ? ' and file uploaded' : ''}.`}
            </p>
          </div>

          <div
            className="animate-slide-up mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8"
            style={{ animationDelay: '0.1s' }}
          >
            <div className="space-y-5">
              {/* Share URL */}
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Share Link
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-lg border border-border bg-secondary/50 px-4 py-2.5 font-mono text-sm text-foreground truncate">
                    {shareUrl}
                  </div>
                  <button
                    onClick={() => handleCopy(shareUrl)}
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/50 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    aria-label="Copy share link"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-accent" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="border-t border-border/50" />

              {/* Proof details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Sender
                  </label>
                  <p className="font-mono text-sm text-foreground/80">
                    {createdDrop.sender_wallet.slice(0, 8)}...
                    {createdDrop.sender_wallet.slice(-6)}
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Created
                  </label>
                  <p className="font-mono text-sm text-foreground/80">
                    {new Date(createdDrop.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  SHA-256 Hash
                </label>
                <div className="flex items-start gap-2">
                  <p className="flex-1 break-all rounded-lg border border-border bg-secondary/30 px-3 py-2 font-mono text-xs text-primary">
                    {createdDrop.content_hash}
                  </p>
                  <button
                    onClick={() => handleCopy(createdDrop.content_hash)}
                    className="mt-1 flex-shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                    aria-label="Copy hash"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {createdDrop.access_mode !== 'public' && (
                <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/10 px-3 py-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-xs text-primary">
                    {createdDrop.access_mode === 'wallet'
                      ? `Gated to wallet: ${createdDrop.recipient_wallet?.slice(0, 8)}...`
                      : `Gated to email: ${createdDrop.recipient_email}`}
                  </span>
                </div>
              )}

              {proofTx ? (
                <div className="flex items-center gap-2 rounded-lg bg-accent/5 border border-accent/20 px-3 py-2">
                  <Shield className="h-4 w-4 text-accent" />
                  <span className="text-xs text-accent">
                    Proof recorded on Solana.{' '}
                    <a
                      href={`https://explorer.solana.com/tx/${proofTx}?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:opacity-80"
                    >
                      View on Explorer
                    </a>
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg bg-secondary/40 border border-border/30 px-3 py-2">
                  <Shield className="h-4 w-4 text-muted-foreground/50" />
                  <span className="text-xs text-muted-foreground/60">
                    {proofError
                      ? 'On-chain proof skipped (deploy program first). Drop is live offchain.'
                      : 'Content stored in Supabase. Connect wallet and deploy program to enable on-chain proof.'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              Create Another Drop
            </button>
            <button
              onClick={() => handleCopy(shareUrl)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
            >
              <Link2 className="h-4 w-4" />
              Copy Link
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  // ── Main form ──
  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Create a Drop
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Paste text or upload a file. We'll hash it and record the proof on Solana.
          </p>
        </div>

        {/* Disclaimer */}
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-500" />
          <p className="text-xs leading-relaxed text-yellow-500/80">
            ProofDrop MVP is for demos and non-sensitive files. Do not upload
            production secrets or credentials.
          </p>
        </div>

        {/* Title */}
        <div className="mb-6">
          <label htmlFor="drop-title" className="mb-2 block text-sm font-medium text-foreground">
            Title
          </label>
          <input
            id="drop-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your drop a name (optional — auto-generated if blank)"
            className="w-full rounded-xl border border-border bg-card/60 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
          />
        </div>

        {/* Mode toggle */}
        <div className="mb-6 flex rounded-xl border border-border bg-card/50 p-1">
          <button
            onClick={() => {
              setMode('text');
              setFile(null);
              setHashPreview(null);
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
              mode === 'text'
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="h-4 w-4" />
            Text
          </button>
          <button
            onClick={() => {
              setMode('file');
              setTextContent('');
              setHashPreview(null);
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
              mode === 'file'
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Upload className="h-4 w-4" />
            File
          </button>
        </div>

        {/* Content input */}
        {mode === 'text' ? (
          <div className="mb-6">
            <label htmlFor="drop-content" className="sr-only">
              Text content
            </label>
            <textarea
              id="drop-content"
              value={textContent}
              onChange={(e) => {
                setTextContent(e.target.value);
                setHashPreview(null);
                setError(null);
              }}
              placeholder="Paste your text here..."
              rows={10}
              className="w-full resize-none rounded-xl border border-border bg-card/60 px-4 py-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
            />
            <div className="mt-1.5 flex justify-between">
              <span className="text-xs text-muted-foreground/50">
                {textContent.length.toLocaleString()} characters
              </span>
              <span className="text-xs text-muted-foreground/50">
                {new TextEncoder().encode(textContent).length > 0
                  ? formatFileSize(new TextEncoder().encode(textContent).length)
                  : '0 B'}
              </span>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            {file ? (
              <div className="rounded-xl border border-border bg-card/60 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {getFileIcon(file.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setHashPreview(null);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    aria-label="Remove file"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-all ${
                  dragActive
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-border bg-card/30 hover:border-border/80 hover:bg-card/50'
                }`}
              >
                <Upload className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Click to upload</span>{' '}
                  or drag and drop
                </p>
                <p className="mt-1 text-xs text-muted-foreground/50">
                  Any file up to 50 MB (no executables)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                  className="hidden"
                  aria-label="File upload"
                />
              </div>
            )}
          </div>
        )}

        {/* Access control */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-foreground">
            Access Control
          </label>
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card/50 p-1">
            {(['public', 'wallet', 'email'] as AccessMode[]).map((am) => (
              <button
                key={am}
                onClick={() => {
                  setAccessMode(am);
                  setRecipientValue('');
                }}
                className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition-all ${
                  accessMode === am
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {am === 'public'
                  ? 'Public Link'
                  : am === 'wallet'
                  ? 'Wallet Gate'
                  : 'Email Gate'}
              </button>
            ))}
          </div>

          {accessMode === 'wallet' && (
            <input
              value={recipientValue}
              onChange={(e) => setRecipientValue(e.target.value)}
              placeholder="Recipient wallet address (Solana pubkey)..."
              className="mt-3 w-full rounded-lg border border-border bg-card/60 px-4 py-2.5 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
              aria-label="Recipient wallet address"
            />
          )}

          {accessMode === 'email' && (
            <input
              value={recipientValue}
              onChange={(e) => setRecipientValue(e.target.value)}
              placeholder="recipient@email.com"
              type="email"
              className="mt-3 w-full rounded-lg border border-border bg-card/60 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
              aria-label="Recipient email address"
            />
          )}
        </div>

        {/* Expiration */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-foreground">
            Expiration
          </label>
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card/50 p-1">
            {(
              [
                { value: 'never', label: 'Never' },
                { value: '24h', label: '24 Hours' },
                { value: '7d', label: '7 Days' },
              ] as { value: ExpirationOption; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setExpiration(opt.value)}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                  expiration === opt.value
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hash preview */}
        {hashPreview && (
          <div className="mb-6 animate-fade-in rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Hash className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium uppercase tracking-wider text-primary">
                SHA-256 Preview
              </span>
            </div>
            <p className="break-all font-mono text-xs text-foreground/80">
              {hashPreview}
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 animate-fade-in flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {!connected ? (
            <button
              onClick={() => setVisible(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90"
            >
              Connect Wallet to Drop
            </button>
          ) : (
            <>
              <button
                onClick={handlePreviewHash}
                disabled={!hasContent || isHashing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isHashing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Hash className="h-4 w-4" />
                )}
                Preview Hash
              </button>

              <button
                onClick={handleSubmit}
                disabled={!hasContent || isSubmitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating drop...
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4" />
                    Drop &amp; Prove
                  </>
                )}
              </button>
            </>
          )}
        </div>

        {/* Info note */}
        <div className="mt-8 rounded-xl border border-border/30 bg-card/20 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground/60">
            <strong className="text-muted-foreground/80">How it works:</strong>{' '}
            Your content is hashed in-browser using SHA-256 — only the hash goes
            on-chain. Content is stored in Supabase and never touches the
            blockchain. The Solana transaction records your wallet address, the
            hash, and a timestamp.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default CreateDrop;