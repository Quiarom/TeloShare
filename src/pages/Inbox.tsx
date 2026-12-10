import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import {
  FileText,
  File,
  Image,
  Copy,
  Check,
  Clock,
  Hash,
  Shield,
  Inbox as InboxIcon,
  ArrowUpRight,
  Fingerprint,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import { truncateHash } from '@/lib/hash';
import { fetchInboxDrops } from '@/lib/drops';
import { shareUrlWithKey } from '@/lib/e2e';
import type { Drop } from '@/lib/supabaseClient';

const Inbox = () => {
  const wallet = useWallet();
  const { connected, publicKey } = wallet;
  const { setVisible } = useWalletModal();
  const [drops, setDrops] = useState<Drop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!connected || !publicKey) {
      setDrops([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchInboxDrops(wallet);
        if (!cancelled) setDrops(result);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'No se pudieron cargar tus recibidos.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [connected, publicKey, wallet]);

  const handleCopy = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }, []);

  const getTypeIcon = (type: string) => {
    if (type === 'image') return <Image className="h-4 w-4" />;
    if (type === 'file') return <File className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const getAccessBadge = (mode: string) => {
    const styles: Record<string, string> = {
      public: 'border-accent/20 bg-accent/5 text-accent',
      wallet: 'border-primary/20 bg-primary/5 text-primary',
      email: 'border-yellow-500/20 bg-yellow-500/5 text-yellow-500',
    };
    return styles[mode] || styles.public;
  };

  const getAccessLabel = (mode: string) => {
    if (mode === 'public') return 'Link público';
    if (mode === 'wallet') return 'Solo con wallet';
    if (mode === 'email') return 'Solo con email';
    return mode;
  };

  const getStatusLabel = (status: string) => {
    if (status === 'active') return 'Activo';
    if (status === 'opened') return 'Abierto';
    if (status === 'expired') return 'Expirado';
    return status;
  };

  const getStatusBadge = (status: string) => {
    if (status === 'opened') return 'border-accent/20 bg-accent/5 text-accent';
    if (status === 'expired') return 'border-yellow-500/20 bg-yellow-500/5 text-yellow-500';
    return 'border-border bg-secondary/30 text-muted-foreground';
  };

  const formatRelativeTime = (ts: string) => {
    const seconds = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (seconds < 60) return 'recién';
    if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
    return `hace ${Math.floor(seconds / 86400)} d`;
  };

  if (!connected) {
    return (
      <Layout>
        <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Conecta tu wallet
          </h1>
          <p className="mt-2 text-muted-foreground">
            Conecta tu wallet para ver los shares que te enviaron.
          </p>
          <button
            onClick={() => setVisible(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90"
          >
            Conectar wallet
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Recibidos
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Shares enviados a{' '}
              {publicKey && (
                <span className="font-mono">
                  {publicKey.toBase58().slice(0, 8)}...
                  {publicKey.toBase58().slice(-6)}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Stats bar */}
        <div className="mb-8 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-border/50 bg-card/40 p-4">
            <p className="text-xs text-muted-foreground">Total recibidos</p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground">
              {drops.length}
            </p>
          </div>
          <div className="rounded-xl border border-border/50 bg-card/40 p-4">
            <p className="text-xs text-muted-foreground">Sin abrir</p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground">
              {drops.filter((d) => d.status === 'active').length}
            </p>
          </div>
          <div className="rounded-xl border border-border/50 bg-card/40 p-4">
            <p className="text-xs text-muted-foreground">Pruebas en Solana</p>
            <p className="mt-1 font-display text-2xl font-bold text-accent">
              {drops.filter((d) => d.solana_tx).length}
            </p>
          </div>
        </div>

        {loading && <LoadingState message="Cargando recibidos..." />}

        {error && !loading && (
          <ErrorMessage
            title="No se pudieron cargar tus recibidos"
            message={error}
            showHomeLink={false}
          />
        )}

        {!loading && !error && (
          <div className="space-y-3">
            {drops.length === 0 ? (
              <EmptyState
                message="Todavía no recibiste ningún share."
                actionLabel="Crear share"
                actionTo="/create"
              />
            ) : (
              drops.map((drop) => (
                <div
                  key={drop.id}
                  className="group rounded-xl border border-border/50 bg-card/40 p-4 transition-all hover:border-border hover:bg-card/60 sm:p-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                      {getTypeIcon(drop.content_type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={shareUrlWithKey(drop.id).replace(window.location.origin, '')}
                            className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                          >
                            {drop.title}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${getAccessBadge(drop.access_mode)}`}>
                              {getAccessLabel(drop.access_mode)}
                            </span>
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${getStatusBadge(drop.status)}`}>
                              {getStatusLabel(drop.status)}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground/60">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(drop.created_at)}
                            </span>
                          </div>
                        </div>

                        <div className="hidden flex-shrink-0 items-center gap-1.5 sm:flex">
                          <Link
                            to={`/receipt/${drop.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-secondary hover:text-foreground"
                            title="Ver detalles"
                            aria-label="Ver detalles"
                          >
                            <Fingerprint className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleCopy(shareUrlWithKey(drop.id), drop.id);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-secondary hover:text-foreground"
                            title="Copiar link"
                            aria-label="Copiar link del share"
                          >
                            {copied === drop.id ? (
                              <Check className="h-3.5 w-3.5 text-accent" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <Link
                            to={shareUrlWithKey(drop.id).replace(window.location.origin, '')}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-secondary hover:text-foreground"
                            title="Abrir share"
                            aria-label="Abrir share"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <Hash className="h-3 w-3 text-primary/40" />
                        <span className="font-mono text-[11px] text-primary/50">
                          {truncateHash(drop.content_hash, 12)}
                        </span>
                      </div>

                      {/* Sender info */}
                      {drop.sender_wallet && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <InboxIcon className="h-3 w-3 text-muted-foreground/40" />
                          <span className="font-mono text-[11px] text-muted-foreground/50">
                            de {drop.sender_wallet.slice(0, 6)}...{drop.sender_wallet.slice(-4)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Inbox;
