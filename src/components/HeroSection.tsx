import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Zap } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

const HeroSection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  return (
    <section className="relative overflow-hidden">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary/[0.06] blur-[120px]" />
        <div className="absolute right-0 top-1/2 h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-accent/[0.04] blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
        <div className="mx-auto max-w-3xl text-center">
          {/* Badge */}
          <div className="animate-slide-up mb-8 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/50 px-4 py-1.5 backdrop-blur-sm">
            <div className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="text-xs font-medium text-muted-foreground">
              Solana Vibe Bootcamp
            </span>
          </div>

          {/* Headline */}
          <h1
            className="animate-slide-up font-display text-5xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl"
            style={{ animationDelay: '0.1s' }}
          >
            Paste. Drop.{' '}
            <span className="gradient-text">Prove.</span>
          </h1>

          {/* Subheadline */}
          <p
            className="animate-slide-up mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl"
            style={{ animationDelay: '0.2s' }}
          >
            Share text, images, or files with anyone — and record
            an immutable SHA-256 proof on Solana. Content stays private.
            The proof lives forever.
          </p>

          {/* CTA */}
          <div
            className="animate-slide-up mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
            style={{ animationDelay: '0.3s' }}
          >
            {connected ? (
              <Link
                to="/create"
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30"
              >
                Create a Drop
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <button
                onClick={() => setVisible(true)}
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30"
              >
                Connect Wallet to Start
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            )}

            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-7 py-3.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
            >
              How it works
            </a>
          </div>

          {/* Quick stats */}
          <div
            className="animate-slide-up mx-auto mt-16 flex max-w-lg items-center justify-center gap-8 sm:gap-12"
            style={{ animationDelay: '0.4s' }}
          >
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-primary/70" />
              <span className="text-sm text-muted-foreground">
                End-to-end private
              </span>
            </div>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2.5">
              <Zap className="h-4 w-4 text-accent/70" />
              <span className="text-sm text-muted-foreground">
                {'<'}1s on-chain proof
              </span>
            </div>
          </div>
        </div>

        {/* Visual element — hash preview card */}
        <div
          className="animate-slide-up mx-auto mt-20 max-w-2xl"
          style={{ animationDelay: '0.5s' }}
        >
          <div className="gradient-border rounded-2xl">
            <div className="rounded-2xl bg-card p-6 sm:p-8">
              {/* Mini terminal header */}
              <div className="mb-4 flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
                <div className="h-2.5 w-2.5 rounded-full bg-accent/60" />
                <span className="ml-3 text-xs text-muted-foreground/50 font-mono">
                  proof_receipt.log
                </span>
              </div>

              {/* Proof content */}
              <div className="space-y-3 font-mono text-xs sm:text-sm">
                <div className="flex flex-wrap gap-x-2">
                  <span className="text-primary">sender</span>
                  <span className="text-muted-foreground/50">:</span>
                  <span className="text-foreground/80">7xKX...m9Dp</span>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <span className="text-accent">sha256</span>
                  <span className="text-muted-foreground/50">:</span>
                  <span className="text-foreground/80 break-all">
                    e3b0c44298fc1c149afbf4c8996fb924...
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <span className="text-muted-foreground">timestamp</span>
                  <span className="text-muted-foreground/50">:</span>
                  <span className="text-foreground/80">1717027200</span>
                </div>
                <div className="mt-2 border-t border-border/50 pt-3 flex flex-wrap gap-x-2">
                  <span className="text-accent">status</span>
                  <span className="text-muted-foreground/50">:</span>
                  <span className="text-accent">confirmed on solana devnet</span>
                  <span className="animate-pulse-glow text-accent">●</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
