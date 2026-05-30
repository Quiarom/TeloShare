import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

const CTASection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  return (
    <section className="border-t border-border/30">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-card/50 p-10 sm:p-16 text-center">
          {/* Background decorations */}
          <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-primary/[0.08] blur-[80px]" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-accent/[0.06] blur-[80px]" />

          <div className="relative">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Ready to drop your first proof?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base text-muted-foreground">
              It takes less than 30 seconds. Connect your wallet, paste your
              content, and get an immutable Solana receipt.
            </p>

            <div className="mt-8">
              {connected ? (
                <Link
                  to="/create"
                  className="group inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30"
                >
                  Create Your First Drop
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <button
                  onClick={() => setVisible(true)}
                  className="group inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30"
                >
                  Connect Wallet
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
