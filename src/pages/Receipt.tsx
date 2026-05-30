import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  Shield,
  Copy,
  Check,
  Hash,
  FileText,
  File,
  Image,
  Clock,
  User,
  Fingerprint,
  ExternalLink,
  AlertTriangle,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import { fetchDrop } from '@/lib/drops';
import type { Drop } from '@/lib/supabaseClient';

type RowProps = { label: string; icon: ReactNode; children: ReactNode };

function Row({ label, icon, children }: RowProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-muted-foreground/50">{icon}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-center gap-2 text-right">{children}</div>
    </div>
  );
}

function Divider() {
  return <div className="border-t border-border/30" />;
}

const Receipt = () => {
  const { dropId } = useParams<{ dropId: string }>();
  const { publicKey } = useWallet();

  const [drop, setDrop] = useState<Drop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!dropId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const walletAddr = publicKey?.toBase58();
        const result = await fetchDrop(dropId, walletAddr);
        if (!cancelled) setDrop(result);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load receipt.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [dropId, publicKey]);

  const handleCopyProof = useCallback(() => {
    if (!drop) return;
    const proof = {
      drop_id: drop.id,
      title: drop.title,
      sender_wallet: drop.sender_wallet,
      recipient_wallet: drop.recipient_wallet,
      access_mode: drop.access_mode,
      content_type: drop.content_type,
      content_hash: drop.content_hash,
      status: drop.status,
      created_at: drop.created_at,
      expires_at: drop.expires_at,
      solana_tx: drop.solana_tx,
    };
    navigator.clipboard.writeText(JSON.stringify(proof, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [drop]);

  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading receipt..." />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <ErrorMessage title="Error loading receipt" message={error} />
      </Layout>
    );
  }

  if (!drop) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Receipt not found
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Drop doesn't exist or you don't have access.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
          >
            Back to Dashboard
          </Link>
        </div>
      </Layout>
    );
  }

  const contentIcon =
    drop.content_type === 'image' ? (
      <Image className="h-4 w-4" />
    ) : drop.content_type === 'file' ? (
      <File className="h-4 w-4" />
    ) : (
      <FileText className="h-4 w-4" />
    );

  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Fingerprint className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Drop Receipt
              </h1>
              <p className="text-sm text-muted-foreground">{drop.title}</p>
            </div>
          </div>

          {/* Proof status */}
          {drop.solana_tx ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3">
              <Shield className="h-4 w-4 flex-shrink-0 text-accent" />
              <span className="text-sm text-accent">Proof recorded on Solana</span>
              <a
                href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-xs text-accent underline hover:opacity-80"
                aria-label="View on Solana Explorer"
              >
                View on Solana Explorer
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-4 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-500" />
              <span className="text-sm text-yellow-500/80">
                On-chain proof has not been recorded yet. The off-chain drop still
                exists.
              </span>
            </div>
          )}
        </div>

        {/* Receipt card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="space-y-4">
            <Row label="Drop ID" icon={<Hash className="h-4 w-4" />}>
              <span className="font-mono text-xs text-foreground/80 break-all text-right">
                {drop.id}
              </span>
            </Row>

            <Divider />

            <Row label="Sender" icon={<User className="h-4 w-4" />}>
              <span className="font-mono text-sm text-foreground/80">
                {drop.sender_wallet.slice(0, 8)}...{drop.sender_wallet.slice(-6)}
              </span>
            </Row>

            {drop.recipient_wallet && (
              <>
                <Divider />
                <Row label="Recipient" icon={<User className="h-4 w-4" />}>
                  <span className="font-mono text-sm text-foreground/80">
                    {drop.recipient_wallet.slice(0, 8)}...
                    {drop.recipient_wallet.slice(-6)}
                  </span>
                </Row>
              </>
            )}

            <Divider />

            <Row label="Access Mode" icon={<Lock className="h-4 w-4" />}>
              <span className="inline-flex items-center rounded-md border border-primary/20 bg-primary/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                {drop.access_mode}
              </span>
            </Row>

            <Divider />

            <Row label="Content Type" icon={contentIcon}>
              <span className="text-sm capitalize text-foreground/80">
                {drop.content_type}
              </span>
            </Row>

            <Divider />

            <Row label="Status" icon={<Shield className="h-4 w-4" />}>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                  drop.status === 'opened'
                    ? 'border-accent/20 bg-accent/5 text-accent'
                    : drop.status === 'expired'
                    ? 'border-yellow-500/20 bg-yellow-500/5 text-yellow-500'
                    : 'border-border bg-secondary/30 text-muted-foreground'
                }`}
              >
                {drop.status}
              </span>
            </Row>

            <Divider />

            {/* Content hash — full width */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">SHA-256 Hash</span>
              </div>
              <p className="break-all rounded-lg bg-secondary/30 px-3 py-2 font-mono text-xs text-primary/90">
                {drop.content_hash}
              </p>
            </div>

            <Divider />

            <Row label="Created" icon={<Clock className="h-4 w-4" />}>
              <span className="font-mono text-sm text-foreground/80">
                {new Date(drop.created_at).toLocaleString()}
              </span>
            </Row>

            {drop.expires_at && (
              <>
                <Divider />
                <Row label="Expires" icon={<Clock className="h-4 w-4" />}>
                  <span className="font-mono text-sm text-foreground/80">
                    {new Date(drop.expires_at).toLocaleString()}
                  </span>
                </Row>
              </>
            )}

            {drop.storage_path && (
              <>
                <Divider />
                <Row label="Storage Path" icon={<File className="h-4 w-4" />}>
                  <span className="font-mono text-xs text-foreground/60 break-all text-right max-w-[200px]">
                    {drop.storage_path}
                  </span>
                </Row>
              </>
            )}

            {drop.solana_tx && (
              <>
                <Divider />
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted-foreground/50" />
                    <span className="text-xs text-muted-foreground">
                      Solana Transaction
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <p className="flex-1 break-all rounded-lg bg-secondary/30 px-3 py-2 font-mono text-xs text-accent/90">
                      {drop.solana_tx}
                    </p>
                    <a
                      href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 flex-shrink-0 text-muted-foreground/50 transition-colors hover:text-foreground"
                      aria-label="View transaction on Solana Explorer"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleCopyProof}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? 'Copied!' : 'Copy Proof'}
          </button>
          <Link
            to={`/drop/${drop.id}`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Drop
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </Layout>
  );
};

export default Receipt;
