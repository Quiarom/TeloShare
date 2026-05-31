import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { PrimaryLink, SecondaryLink } from '@/components/landing/LandingPrimitives';

const CTASection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  const items = ['Crear share', 'Elegir público o wallet', 'Copiar link'];

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-[1480px] px-6 py-24 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="surface-card grid gap-10 rounded-2xl p-8 md:grid-cols-[1.05fr_0.95fr] md:p-12"
        >
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">Empezar</p>
            <h2 className="max-w-[16ch] font-display text-3xl font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
              Manda el próximo link con control.
            </h2>
            <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-muted-foreground">
              Conecta tu wallet y crea el primer share en menos de un minuto. Sin cuenta, sin email, sin fricción.
            </p>
          </div>

          <div className="flex flex-col justify-between gap-6">
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/20">
                    <Check className="h-3 w-3 text-accent" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 sm:flex-row">
              {connected ? (
                <PrimaryLink to="/create">Crear share</PrimaryLink>
              ) : (
                <button
                  onClick={() => setVisible(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 active:scale-[0.98]"
                >
                  Conectar wallet
                </button>
              )}
              <SecondaryLink to="/inbox">Recibidos</SecondaryLink>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
