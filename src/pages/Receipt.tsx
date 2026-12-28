import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  Shield,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import { fetchDrop } from '@/lib/drops';
import { shareUrlWithKey } from '@/lib/e2e';
import type { Drop } from '@/lib/supabaseClient';

type RowProps = { label: string; children: ReactNode };

function Row({ label, children }: RowProps) {
  return (
    <div className="flex items-start justify-between gap-8 px-6 py-4">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}

const Receipt = () => {
  const { dropId } = useParams<{ dropId: string }>();
  const wallet = useWallet();
  const { publicKey } = wallet;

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
        const result = await fetchDrop(dropId, publicKey ? wallet : undefined);
        if (!cancelled) setDrop(result.drop);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'No se pudo cargar los detalles.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [dropId, publicKey, wallet]);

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
    return <Layout><LoadingState message="Cargando detalles..." /></Layout>;
  }

  if (error) {
    return <Layout><ErrorMessage title="Error al cargar los detalles" message={error} /></Layout>;
  }

  if (!drop) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Share no encontrado</h1>
          <p className="mt-2 text-base text-muted-foreground">
            El share no existe o no tenés acceso.
          </p>
          <Link
            to="/dashboard"
            className="mt-8 inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            Volver al inicio
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Detalles del share</h1>
          <p className="mt-1 text-base text-muted-foreground">Información del envío.</p>
          <p className="mt-2 text-sm text-muted-foreground/60">{drop.title}</p>
        </div>

        {/* Solana proof status */}
        {drop.solana_tx ? (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-accent/20 bg-accent/5 px-4 py-3">
            <Shield className="h-4 w-4 shrink-0 text-accent" />
            <span className="text-sm text-accent">Prueba registrada en Solana.</span>
            <a
              href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 text-sm text-accent underline hover:opacity-80 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
            >
              Ver en explorador
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <div className="mb-6 rounded-lg border border-border bg-secondary/20 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              La prueba en Solana todavía no se registró. El share sigue disponible según su configuración.
            </p>
          </div>
        )}

        {/* Details card */}
        <div className="rounded-xl border border-border bg-card">
          <div className="divide-y divide-border/30">

            <Row label="ID del share">
              <span className="break-all font-mono text-sm text-foreground/80">{drop.id}</span>
            </Row>

            <Row label="Remitente">
              <span className="font-mono text-sm text-foreground/80">
                {drop.sender_wallet.slice(0, 8)}...{drop.sender_wallet.slice(-6)}
              </span>
            </Row>

            {drop.recipient_wallet && (
              <Row label="Destinatario">
                <span className="font-mono text-sm text-foreground/80">
                  {drop.recipient_wallet.slice(0, 8)}...{drop.recipient_wallet.slice(-6)}
                </span>
              </Row>
            )}

            {drop.recipient_email && (
              <Row label="Destinatario">
                <span className="text-sm text-foreground/80">{drop.recipient_email}</span>
              </Row>
            )}

            <Row label="Acceso">
              <span className="text-sm text-foreground/80">
                {drop.access_mode === 'public' ? 'Link público' : drop.access_mode === 'wallet' ? 'Solo con wallet' : 'Solo con email'}
              </span>
            </Row>

            <Row label="Tipo de contenido">
              <span className="text-sm text-foreground/80">
                {drop.content_type === 'text' ? 'Texto' : drop.content_type === 'image' ? 'Imagen' : 'Archivo'}
              </span>
            </Row>

            <Row label="Estado">
              <span className={`text-sm font-medium ${
                drop.status === 'opened' ? 'text-accent' :
                drop.status === 'expired' ? 'text-yellow-500' :
                'text-foreground/80'
              }`}>
                {drop.status === 'active' ? 'Activo' : drop.status === 'opened' ? 'Abierto' : drop.status === 'expired' ? 'Expirado' : drop.status}
              </span>
            </Row>

            <Row label="Creado">
              <span className="text-sm text-foreground/80">{new Date(drop.created_at).toLocaleString()}</span>
            </Row>

            {drop.expires_at && (
              <Row label="Expira">
                <span className="text-sm text-foreground/80">{new Date(drop.expires_at).toLocaleString()}</span>
              </Row>
            )}

          </div>

          {/* Content hash — full width */}
          <div className="border-t border-border/30 px-6 py-4">
            <p className="mb-2 text-sm text-muted-foreground">Huella del contenido</p>
            <p className="break-all rounded-lg bg-secondary/30 px-3 py-2.5 font-mono text-sm text-primary/80">
              {drop.content_hash}
            </p>
          </div>

          {/* Solana tx — full width */}
          {drop.solana_tx && (
            <div className="border-t border-border/30 px-6 py-4">
              <p className="mb-2 text-sm text-muted-foreground">Transacción en Solana</p>
              <div className="flex items-start gap-3">
                <p className="flex-1 break-all rounded-lg bg-secondary/30 px-3 py-2.5 font-mono text-sm text-accent/80">
                  {drop.solana_tx}
                </p>
                <a
                  href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Ver transacción en Solana Explorer"
                  className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Explanation */}
        <p className="mt-4 text-xs text-muted-foreground/50">
          Estos detalles no guardan el archivo en la cadena. Muestran remitente, destinatario, huella del contenido, fecha, estado y transacción en Solana cuando esté disponible.
        </p>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleCopyProof}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copiado' : 'Copiar detalles'}
          </button>
          <Link
            to={shareUrlWithKey(drop.id).replace(window.location.origin, '')}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-base font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al share
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-base font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            Mis shares
          </Link>
        </div>

      </div>
    </Layout>
  );
};

export default Receipt;
