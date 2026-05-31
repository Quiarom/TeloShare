import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { motion } from 'framer-motion';
import { PrimaryLink, SecondaryLink, SharePreviewCard } from '@/components/landing/LandingPrimitives';

const HeroSection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  return (
    <section className="relative bg-background">
      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-[1480px] items-center gap-16 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="text-xs font-medium text-muted-foreground">
              Construido para builders en Solana
            </span>
          </div>

          <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-0.04em] text-foreground sm:text-6xl lg:text-7xl">
            Comparte por link.
            <br />
            <span className="text-primary">Abre con wallet.</span>
          </h1>

          <p className="mt-7 max-w-[58ch] text-lg leading-relaxed text-muted-foreground">
            Convierte texto, código, imágenes o archivos en un link. Público cuando alcanza, bloqueado por wallet cuando importa quién entra. Sin cuentas, sin fricción.
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            {connected ? (
              <PrimaryLink to="/create">Crear share</PrimaryLink>
            ) : (
              <button
                type="button"
                onClick={() => setVisible(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 active:scale-[0.98]"
              >
                Conectar wallet
              </button>
            )}
            <SecondaryLink to="/dashboard">Mis shares</SecondaryLink>
          </div>

          <div className="mt-12 grid max-w-xl grid-cols-3 gap-8">
            <div>
              <p className="text-2xl font-semibold text-foreground">Sin cuenta</p>
              <p className="mt-1 text-xs text-muted-foreground">Wallet = identidad</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-foreground">SHA-256</p>
              <p className="mt-1 text-xs text-muted-foreground">Huella cliente</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-foreground">Solana</p>
              <p className="mt-1 text-xs text-muted-foreground">Prueba opcional</p>
            </div>
          </div>
        </motion.div>

        <SharePreviewCard />
      </div>
    </section>
  );
};

export default HeroSection;
