import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import {
  Plus,
  FileText,
  File,
  Image,
  Copy,
  Check,
  Clock,
  Hash,
  Shield,
  Search,
  ArrowUpRight,
  Fingerprint,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import EmptyState from '@/components/EmptyState';
import { truncateHash } from '@/lib/hash';
import { fetchMyDrops } from '@/lib/drops';
import { shareUrlWithKey } from '@/lib/e2e';
import type { Drop } from '@/lib/supabaseClient';

const Dashboard = () => {
  const wallet = useWallet();
  const { connected, publicKey } = wallet;
  const { setVisible } = useWalletModal();
  const [drops, setDrops] = useState<Drop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Fetch drops when wallet connects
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
        const result = await fetchMyDrops(wallet);
        if (!cancelled) setDrops(result);
      } catch (err) {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : 'No se pudieron cargar tus shares.'
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [connected, publicKey, wallet]);

  const handleCopy = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }, []);

  const filteredDrops = drops.filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase())
  );

  const getTypeIcon = (type: string, title: string) => {
    if (type === 'image') return <Image className="h-4 w-4" />;
    if (type === 'file') {
      if (title.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i))
        return <Image className="h-4 w-4" />;
      return <File className="h-4 w-4" />;
    }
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

  const formatRelativeTime = (ts: string) => {
    const seconds = Math.floor(
      (Date.now() - new Date(ts).getTime()) / 1000
    );
    if (seconds < 60) return 'recién';
    if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
    return `hace ${Math.floor(seconds / 86400)} d`;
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
    if (status === 'opened')
      return 'border-accent/20 bg-accent/5 text-accent';
    if (status === 'expired')
      return 'border-yellow-500/20 bg-yellow-500/5 text-yellow-500';
    return 'border-border bg-secondary/30 text-muted-foreground';
  };

  // ── Not connected ──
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
            Conecta tu wallet para ver y gestionar tus shares.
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
              Mis shares
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {publicKey ? (
                <span className="font-mono">
                  {publicKey.toBase58().slice(0, 8)}...
                  {publicKey.toBase58().slice(-6)}
                </span>
              ) : (
                'Tus shares'
              )}
            </p>
          </div>
          <Link
            to="/create"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Crear share
          </Link>
        </div>

        {/* Stats bar */}
        <div className="mb-8 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-border/50 bg-card/40 p-4">
            <p className="text-xs text-muted-foreground">Total de shares</p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground">
              {drops.length}
            </p>
          </div>
          <div className="rounded-xl border border-border/50 bg-card/40 p-4">
            <p className="text-xs text-muted-foreground">Activos</p>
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

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/50" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar shares..."
              className="w-full rounded-xl border border-border bg-card/50 py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
              aria-label="Buscar shares"
            />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <LoadingState message="Cargando tus shares..." />
        )}

        {/* Error */}
        {error && !loading && (
          <ErrorMessage
            title="No se pudieron cargar tus shares"
            message={error}
            showHomeLink={false}
          />
        )}

        {/* Drops list */}
        {!loading && !error && (
          <div className="space-y-3">
            {filteredDrops.length === 0 ? (
              <EmptyState
                message={
                  search
                    ? 'Ningún share coincide con tu búsqueda.'
                    : '¡Todavía no creaste ningún share!'
                }
                actionLabel={search ? undefined : 'Crear share'}
                actionTo={search ? undefined : '/create'}
              />
            ) : (
              filteredDrops.map((drop) => (
                <div
                  key={drop.id}
                  className="group rounded-xl border border-border/50 bg-card/40 p-4 transition-all hover:border-border hover:bg-card/60 sm:p-5"
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                      {getTypeIcon(drop.content_type, drop.title)}
                    </div>

                    {/* Content */}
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
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${getAccessBadge(
                                drop.access_mode
                              )}`}
                            >
                              {getAccessLabel(drop.access_mode)}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${getStatusBadge(
                                drop.status
                              )}`}
                            >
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
                              handleCopy(
                                shareUrlWithKey(drop.id),
                                drop.id
                              );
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

                      {/* Hash row */}
                      <div className="mt-2 flex items-center gap-2">
                        <Hash className="h-3 w-3 text-primary/40" />
                        <span className="font-mono text-[11px] text-primary/50">
                          {truncateHash(drop.content_hash, 12)}
                        </span>
                      </div>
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

export default Dashboard;