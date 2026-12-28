import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWallet, useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import {
  Shield,
  Copy,
  Check,
  File,
  Image,
  Download,
  ExternalLink,
  Clock,
  Loader2,
  AlertTriangle,
  Link2,
  Lock,
  Fingerprint,
} from 'lucide-react';
import Layout from '@/components/Layout';
import LoadingState from '@/components/LoadingState';
import ErrorMessage from '@/components/ErrorMessage';
import { truncateHash, computeSHA256, formatFileSize } from '@/lib/hash';
import { fetchDrop, downloadDropFile, markDropOpened } from '@/lib/drops';
import { decryptBlobFromLink, decryptTextFromLink, importLinkEncryptionKey, saveLinkKey, isEncryptedBlob, isEncryptedText, linkKeyFromLocation } from '@/lib/e2e';
import { markOpenedOnChain } from '@/lib/anchor';
import type { Drop } from '@/lib/supabaseClient';

const ViewDrop = () => {
  const { dropId } = useParams<{ dropId: string }>();
  const wallet = useWallet();
  const { publicKey } = wallet;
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
  const [downloading, setDownloading] = useState(false);
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [decryptionError, setDecryptionError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!dropId) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchDrop(dropId, publicKey ? wallet : undefined);
        if (!cancelled) {
          setDrop(result.drop);
          setFileUrl(result.fileUrl ?? null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'No se pudo cargar el share.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [dropId, publicKey, wallet]);

  useEffect(() => {
    if (!drop?.text_content || !isEncryptedText(drop.text_content)) {
      setDecryptedText(drop?.text_content ?? null);
      return;
    }
    const encodedKey = linkKeyFromLocation(dropId);
    if (!encodedKey) {
      setDecryptionError('Este share está cifrado. Abrí el link completo con el fragmento #k= para verlo.');
      return;
    }
    importLinkEncryptionKey(encodedKey)
      .then((key) => decryptTextFromLink(drop.text_content!, key))
      .then((text) => {
        saveLinkKey(drop.id, encodedKey);
        setDecryptedText(text);
        setDecryptionError(null);
      })
      .catch(() => setDecryptionError('No se pudo descifrar este share con la clave del link.'));
  }, [drop, dropId]);

  useEffect(() => {
    if (!drop || drop.content_type !== 'image' || !fileUrl) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    const loadPreview = async () => {
      const response = await fetch(fileUrl);
      if (!response.ok) return;
      const encrypted = await response.blob();
      if (!(await isEncryptedBlob(encrypted))) {
        if (!cancelled) setPreviewUrl(fileUrl);
        return;
      }
      const encodedKey = linkKeyFromLocation(dropId);
      if (!encodedKey) return;
      const key = await importLinkEncryptionKey(encodedKey);
      const plaintext = await decryptBlobFromLink(encrypted, key);
      saveLinkKey(drop.id, encodedKey);
      objectUrl = URL.createObjectURL(plaintext);
      if (!cancelled) setPreviewUrl(objectUrl);
    };
    loadPreview().catch(() => undefined);
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [drop, dropId, fileUrl]);

  useEffect(() => {
    if (!drop || !publicKey || openedCalledRef.current) return;
    if (drop.access_mode !== 'wallet') return;
    if (isEncryptedText(drop.text_content ?? '') && !decryptedText) return;
    if (drop.recipient_wallet !== publicKey.toBase58()) return;
    if (drop.status === 'opened') return;
    openedCalledRef.current = true;
    markDropOpened(drop.id, wallet).catch((err) => console.warn('markDropOpened failed:', err));
    if (anchorWallet) {
      markOpenedOnChain({ dropId: drop.id, connection, wallet: anchorWallet }).catch((err) =>
        console.warn('markOpenedOnChain failed:', err)
      );
    }
  }, [drop, publicKey, wallet, anchorWallet, connection, decryptedText]);

  const handleDownload = useCallback(async () => {
    if (!drop?.storage_path || !fileUrl) return;
    setDownloading(true);
    try {
      const encodedKey = linkKeyFromLocation(dropId);
      const key = encodedKey ? await importLinkEncryptionKey(encodedKey) : undefined;
      await downloadDropFile(fileUrl, drop.file_name || 'descarga', key, drop.id, encodedKey ?? undefined);
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(false);
    }
  }, [drop, dropId, fileUrl]);

  const handleCopy = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }, []);

  const handleVerify = useCallback(async () => {
    if (!drop || !decryptedText) return;
    setVerifying(true);
    try {
      const reHash = await computeSHA256(decryptedText);
      setVerified(reHash === drop.content_hash);
    } catch {
      setVerified(false);
    } finally {
      setVerifying(false);
    }
  }, [drop, decryptedText]);

  // ── Loading ──
  if (loading) {
    return <Layout><LoadingState message="Cargando share..." /></Layout>;
  }

  // ── Error ──
  if (error) {
    return <Layout><ErrorMessage title="No se pudo cargar el share" message={error} /></Layout>;
  }

  // ── Not found ──
  if (!drop) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Share no encontrado</h1>
          <p className="mt-2 text-base text-muted-foreground">
            Este share no existe, expiró o no tenés acceso.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            Volver al inicio
          </Link>
        </div>
      </Layout>
    );
  }

  // ── Wallet-gate ──
  const isWalletGated =
    drop.access_mode === 'wallet' &&
    drop.recipient_wallet &&
    publicKey?.toBase58() !== drop.recipient_wallet;

  if (isWalletGated) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Wallet requerida</h1>
          <p className="mt-2 text-base text-muted-foreground">
            Este share está bloqueado para otra wallet. Conectá la wallet a la que fue enviado para poder abrirlo.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            Volver al inicio
          </Link>
        </div>
      </Layout>
    );
  }

  // ── Expired ──
  const isExpired = drop.expires_at && new Date(drop.expires_at) < new Date();

  if (isExpired) {
    return (
      <Layout>
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-32 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-500/10">
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Share expirado</h1>
          <p className="mt-2 text-base text-muted-foreground">
            Este share expiró el {new Date(drop.expires_at!).toLocaleDateString()}.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
          >
            Volver al inicio
          </Link>
        </div>
      </Layout>
    );
  }

  const shareUrl = `${window.location.origin}/drop/${drop.id}${linkKeyFromLocation(drop.id) ? `#k=${linkKeyFromLocation(drop.id)}` : ''}`;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">

        {/* Public notice */}
        {drop.access_mode === 'public' && (
          <div className="mb-6 rounded-lg border border-border/60 bg-secondary/20 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              Este share es público. Cualquiera con el link puede verlo.
            </p>
          </div>
        )}

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{drop.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {drop.content_type === 'text' ? 'Texto' : drop.content_type === 'image' ? 'Imagen' : 'Archivo'}
              {' · '}
              {new Date(drop.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/receipt/${drop.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Fingerprint className="h-4 w-4" />
              Ver detalles
            </Link>
            <button
              onClick={() => handleCopy(shareUrl, 'shareUrl')}
              aria-label="Copiar link"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
            >
              {copied === 'shareUrl' ? <Check className="h-4 w-4 text-accent" /> : <Link2 className="h-4 w-4" />}
              Copiar link
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="mb-6 rounded-xl border border-border bg-card">
          {drop.content_type === 'text' && drop.text_content ? (
            <div className="p-6 sm:p-8">
              <div className="rounded-lg border border-border/50 bg-secondary/20 p-4 sm:p-6">
                <pre className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
                  {decryptedText ?? decryptionError ?? drop.text_content}
                </pre>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={() => handleCopy(decryptedText!, 'content')}
                  disabled={!decryptedText}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {copied === 'content' ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                  {copied === 'content' ? 'Copiado' : 'Copiar texto'}
                </button>
                <button
                  onClick={handleVerify}
                  disabled={verifying}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary ${
                    verified === true
                      ? 'bg-accent/10 text-accent'
                      : verified === false
                      ? 'bg-destructive/10 text-destructive'
                      : 'border border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                  } disabled:opacity-40`}
                >
                  {verifying ? (
                    <><Loader2 className="h-4 w-4 animate-spin" />Verificando...</>
                  ) : verified === true ? (
                    <><Check className="h-4 w-4" />Integridad verificada</>
                  ) : verified === false ? (
                    <><AlertTriangle className="h-4 w-4" />Huella no coincide</>
                  ) : (
                    <><Shield className="h-4 w-4" />Verificar integridad</>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8">
              {drop.content_type === 'image' && previewUrl && (
                <div className="mb-4 overflow-hidden rounded-lg border border-border/50">
                  <img
                    src={previewUrl}
                    alt={drop.file_name || 'Imagen compartida'}
                    className="max-h-[500px] w-full bg-black/10 object-contain"
                  />
                </div>
              )}
              <div className="flex items-center gap-4 rounded-lg border border-border/50 bg-secondary/20 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {drop.content_type === 'image' ? <Image className="h-6 w-6" /> : <File className="h-6 w-6" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium text-foreground">{drop.file_name || 'archivo'}</p>
                  <p className="text-sm text-muted-foreground">
                    {drop.file_size ? formatFileSize(drop.file_size) : 'Tamaño desconocido'}
                  </p>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={!drop.storage_path || downloading}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Descargar
                </button>
              </div>
              {!drop.storage_path && (
                <p className="mt-3 text-sm text-muted-foreground/60">
                  Archivo no disponible. Es posible que la subida haya fallado.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Verification result */}
        {verified === true && (
          <div className="mb-6 rounded-lg border border-accent/20 bg-accent/5 px-4 py-3">
            <p className="text-sm text-accent">
              La huella SHA-256 coincide con el contenido almacenado. El contenido no fue modificado.
            </p>
          </div>
        )}
        {verified === false && (
          <div className="mb-6 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3">
            <p className="text-sm text-destructive">
              La huella no coincide. El contenido puede haber sido modificado después del registro.
            </p>
          </div>
        )}

        {/* Metadata */}
        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border/40 px-6 py-4">
            <h2 className="text-sm font-semibold text-foreground">Detalles del envío</h2>
          </div>
          <div className="divide-y divide-border/30">

            {/* Sender */}
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="text-sm text-muted-foreground">Remitente</span>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm text-foreground">{truncateHash(drop.sender_wallet, 6)}</span>
                <button
                  onClick={() => handleCopy(drop.sender_wallet, 'sender')}
                  aria-label="Copiar dirección del remitente"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {copied === 'sender' ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Content hash */}
            <div className="px-6 py-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Huella del contenido</span>
                <button
                  onClick={() => handleCopy(drop.content_hash, 'hash')}
                  aria-label="Copiar huella del contenido"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {copied === 'hash' ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <p className="break-all rounded-lg bg-secondary/30 px-3 py-2.5 font-mono text-sm text-primary/80">
                {drop.content_hash}
              </p>
            </div>

            {/* Created */}
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="text-sm text-muted-foreground">Creado</span>
              <span className="text-sm text-foreground">{new Date(drop.created_at).toLocaleString()}</span>
            </div>

            {/* Expiration */}
            {drop.expires_at && (
              <div className="flex items-center justify-between gap-4 px-6 py-4">
                <span className="text-sm text-muted-foreground">Expira</span>
                <span className="text-sm text-foreground">{new Date(drop.expires_at).toLocaleString()}</span>
              </div>
            )}

            {/* Access */}
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="text-sm text-muted-foreground">Acceso</span>
              <span className="text-sm text-foreground">
                {drop.access_mode === 'public' ? 'Link público' : drop.access_mode === 'wallet' ? 'Solo con wallet' : 'Solo con email'}
              </span>
            </div>

            {/* Solana tx */}
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="text-sm text-muted-foreground">Prueba en Solana</span>
              {drop.solana_tx ? (
                <a
                  href={`https://explorer.solana.com/tx/${drop.solana_tx}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-primary transition-colors hover:text-primary/80 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary"
                >
                  Ver en explorador
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-sm text-muted-foreground/60">Sin registro todavía</span>
              )}
            </div>

          </div>
        </div>

      </div>
    </Layout>
  );
};

export default ViewDrop;
