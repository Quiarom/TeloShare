import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { motion } from 'framer-motion';

const CTASection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  return (
    <section className="border-t border-border/30">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
          className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between"
        >
          {/* Left: headline */}
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Compartir nunca fue tan fácil.
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Sin cuentas. Sin complicaciones. Solo crea un share.
            </p>
          </div>

          {/* Right: CTA */}
          <div className="flex-shrink-0">
            {connected ? (
              <Link
                to="/create"
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98] active:-translate-y-[1px]"
              >
                Crear share
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <button
                onClick={() => setVisible(true)}
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98] active:-translate-y-[1px]"
              >
                Conectar wallet
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
