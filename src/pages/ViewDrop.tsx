import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWallet, useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import {
  Shield,
  Copy,
  Check,
  Hash,
  FileText,
  File,
  Image,
  Download,
  ExternalLink,
  Clock,
  User,
  Fingerprint,
  Loader2,
  AlertTriangle,
  Link2,
  Lock,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import { truncateHash, computeSHA256, formatFileSize } from '@/lib/hash';
import { fetchDrop, getDropFileUrl, downloadDropFile, markDropOpened } from '@/lib/drops';
import { markOpenedOnChain } from '@/lib/anchor';
import type { Drop } from '@/lib/supabaseClient';

const ViewDrop = () => {
  const { dropId } = useParams<{ dropId: string }>();
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const anchorWallet = useAnchorWallet();
  const openedCalledRef = useRef(false);

  const [drop, setDrop] = useState<Drop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Fetch drop from Supabase
  useEffect(() => {
    if (!dropId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const walletAddr = publicKey?.toBase58();
        const result = await fetchDrop(dropId, walletAddr);
        if (!cancelled) {
          setDrop(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load drop.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [dropId, publicKey]);

  // Load signed URL for file/image drops
  useEffect(() => {
    if (!drop || !drop.storage_path) return;
    if (drop.content_type === 'text') return;

    let cancelled = false;
    const loadUrl = async () => {
      setFileLoading(true);
      try {
        const url = await getDropFileUrl(drop.storage_path!);
        if (!cancelled) setFileUrl(url);
      } catch {
        // Signed URL failed — not critical, download button will retry
        if (!cancelled) setFileUrl(null);
      } finally {
        if (!cancelled) setFileLoading(false);
      }
    };

    loadUrl();
    return () => { cancelled = true; };
  }, [drop]);

  // Mark wallet-gated drop as opened when recipient views it
  useEffect(() => {
    if (!drop || !publicKey || openedCalledRef.current) return;
    if (drop.access_mode !== 'wallet') return;
    if (drop.recipient_wallet !== publicKey.toBase58()) return;
    if (drop.status === 'opened') return;

    openedCalledRef.current = true;
    const walletAddr = publicKey.toBase58();

    markDropOpened(drop.id, walletAddr).catch((err) => {
      console.warn('markDropOpened (Supabase) failed:', err);
    });

    if (anchorWallet) {
      markOpenedOnChain({ dropId: drop.id, connection, wallet: anchorWallet }).catch((err) => {
        console.warn('markOpenedOnChain failed (program not deployed?):', err);
      });
    }
  }, [drop, publicKey, anchorWallet, connection]);

  const handleDownload = useCallback(async () => {
    if (!drop?.storage_path) return;
    setDownloading(true);
    try {
      await downloadDropFile(drop.storage_path, drop.file_name || 'download');
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(false);
    }
  }, [drop]);

  const handleCopy = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }, []);

  const handleVerify = useCallback(async () => {
    if (!drop || !drop.text_content) return;
    setVerifying(true);
    try {
      const reHash = await computeSHA256(drop.text_content);
      setVerified(reHash === drop.content_hash);
    } catch {
      setVerified(false);
    } finally {
      setVerifying(false);
    }
  }, [drop]);

  // ── Loading state ──
  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading drop..." />
      </Layout>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <Layout>
        <ErrorMessage title="Error loading drop" message={error} />
      </Layout>
    );
  }

  // ── Not found state ──
  if (!drop) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Drop not found
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This drop doesn't exist, has expired, or you don't have access.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
          >
            Back to Home
          </Link>
        </div>
      </Layout>
    );
  }

  // ── Expired check (client-side — RLS also enforces via expires_at) ──
  const isExpired =
    drop.expires_at && new Date(drop.expires_at) < new Date();

  if (isExpired) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-500/10">
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Drop expired
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This drop expired on{' '}
            {new Date(drop.expires_at!).toLocaleDateString()}.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
          >
            Back to Home
          </Link>
        </div>
      </Layout>
    );
  }

  const shareUrl = `${window.location.origin}/drop/${drop.id}`;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1">
              <Shield className="h-3.5 w-3.5 text-accent" />
              <span className="text-xs font-medium text-accent">
                {drop.solana_tx ? 'Verified on Solana' : 'Proof Pending'}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              {drop.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Drop ID: {drop.id.slice(0, 8)}...
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Link
              to={`/receipt/${drop.id}`}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="View receipt"
            >
              <Fingerprint className="h-3.5 w-3.5" />
              Receipt
            </Link>
            <button
              onClick={() => handleCopy(shareUrl, 'shareUrl')}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Copy share link"
            >
              {copied === 'shareUrl' ? (
                <Check className="h-3.5 w-3.5 text-accent" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              Copy Link
            </button>
          </div>
        </div>

        {/* Content card */}
        <div className="mb-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
          {drop.content_type === 'text' && drop.text_content ? (
            <div>
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Text Content
                </span>
              </div>
              <div className="rounded-xl border border-border/50 bg-secondary/30 p-4 sm:p-5">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {drop.text_content}
                </p>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => handleCopy(drop.text_content!, 'content')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  aria-label="Copy text content"
                >
                  {copied === 'content' ? (
                    <Check className="h-3 w-3 text-accent" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-center gap-2">
                {drop.content_type === 'image' ? (
                  <Image className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <File className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {drop.content_type === 'image' ? 'Image' : 'File'}
                </span>
              </div>

              {/* Image preview */}
              {drop.content_type === 'image' && fileUrl && (
                <div className="mb-4 overflow-hidden rounded-xl border border-border/50">
                  <img
                    src={fileUrl}
                    alt={drop.file_name || 'Uploaded image'}
                    className="w-full object-contain max-h-[500px] bg-black/20"
                  />
                </div>
              )}

              {/* Image loading */}
              {drop.content_type === 'image' && fileLoading && (
                <div className="mb-4 flex items-center justify-center rounded-xl border border-border/50 bg-secondary/20 py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}

              {/* File info bar */}
              <div className="flex items-center gap-4 rounded-xl border border-border/50 bg-secondary/30 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {drop.content_type === 'image' ? (
                    <Image className="h-6 w-6" />
                  ) : (
                    <File className="h-6 w-6" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {drop.file_name || 'file'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {drop.file_size
                      ? formatFileSize(drop.file_size)
                      : 'Unknown size'}
                  </p>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={!drop.storage_path || downloading}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Download file"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download
                </button>
              </div>

              {!drop.storage_path && (
                <p className="mt-3 text-xs text-muted-foreground/50">
                  File not available. The upload may have failed.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Proof card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Proof Details
              </span>
            </div>
            {drop.content_type === 'text' && drop.text_content && (
              <button
                onClick={handleVerify}
                disabled={verifying}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  verified === true
                    ? 'bg-accent/10 text-accent'
                    : verified === false
                    ? 'bg-destructive/10 text-destructive'
                    : 'border border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                {verifying ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Verifying...
                  </>
                ) : verified === true ? (
                  <>
                    <Check className="h-3 w-3" />
                    Hash Matches
                  </>
                ) : verified === false ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    Mismatch
                  </>
                ) : (
                  <>
                    <Shield className="h-3 w-3" />
                    Verify Hash
                  </>
                )}
              </button>
            )}
          </div>

          <div className="space-y-4">
            {/* Sender */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">Sender</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-foreground/80">
                  {truncateHash(drop.sender_wallet, 6)}
                </span>
                <button
                  onClick={() => handleCopy(drop.sender_wallet, 'sender')}
                  className="text-muted-foreground/50 transition-colors hover:text-foreground"
                  aria-label="Copy sender address"
                >
                  {copied === 'sender' ? (
                    <Check className="h-3 w-3 text-accent" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            <div className="border-t border-border/30" />

            {/* Hash */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">
                  SHA-256 Hash
                </span>
              </div>
              <div className="flex items-start gap-2">
                <p className="flex-1 break-all rounded-lg bg-secondary/30 px-3 py-2 font-mono text-xs text-primary/90">
                  {drop.content_hash}
                </p>
                <button
                  onClick={() => handleCopy(drop.content_hash, 'hash')}
                  className="mt-1.5 flex-shrink-0 text-muted-foreground/50 transition-colors hover:text-foreground"
                  aria-label="Copy hash"
                >
                  {copied === 'hash' ? (
                    <Check className="h-3 w-3 text-accent" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            <div className="border-t border-border/30" />

            {/* Timestamp */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">Created</span>
              </div>
              <span className="font-mono text-sm text-foreground/80">
                {new Date(drop.created_at).toLocaleString()}
              </span>
            </div>

            {/* Expiration */}
            {drop.expires_at && (
              <>
                <div className="border-t border-border/30" />
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground/50" />
                    <span className="text-xs text-muted-foreground">
                      Expires
                    </span>
                  </div>
                  <span className="font-mono text-sm text-foreground/80">
                    {new Date(drop.expires_at).toLocaleString()}
                  </span>
                </div>
              </>
            )}

            {/* Access mode */}
            <div className="border-t border-border/30" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">Access</span>
              </div>
              <span className="inline-flex items-center rounded-md border border-primary/20 bg-primary/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                {drop.access_mode}
              </span>
            </div>

            {/* Solana tx */}
            <div className="border-t border-border/30" />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Solana Transaction
              </span>
              {drop.solana_tx ? (
                <a
                  href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-primary transition-colors hover:text-primary/80"
                >
                  View on Explorer
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-xs text-muted-foreground/50">
                  Pending (Phase 5)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Verification result */}
        {verified === true && (
          <div className="mt-6 animate-fade-in rounded-xl border border-accent/20 bg-accent/5 p-4 text-center">
            <p className="text-sm text-accent">
              Content integrity verified. The SHA-256 hash matches the stored
              record.
            </p>
          </div>
        )}

        {verified === false && (
          <div className="mt-6 animate-fade-in rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-center">
            <p className="text-sm text-destructive">
              Hash mismatch. The content may have been modified after recording.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ViewDrop;