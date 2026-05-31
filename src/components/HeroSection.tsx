import { useState, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Zap, CheckCircle2 } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { motion } from 'framer-motion';

// ── Isolated perpetual animation — never causes parent re-renders ──
const HASH_SNIPPET = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e';
const SENDER_SHORT = '7xKX...m9Dp';
const TIMESTAMP = '1748649600';

const ProofTerminal = memo(function ProofTerminal() {
  const [displayedHash, setDisplayedHash] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    let typeTimer: ReturnType<typeof setInterval>;
    let confirmTimer: ReturnType<typeof setTimeout>;
    let resetTimer: ReturnType<typeof setTimeout>;

    const startCycle = () => {
      setDisplayedHash('');
      setConfirmed(false);
      let charIndex = 0;

      typeTimer = setInterval(() => {
        charIndex++;
        setDisplayedHash(HASH_SNIPPET.slice(0, charIndex));
        if (charIndex >= HASH_SNIPPET.length) {
          clearInterval(typeTimer);
          confirmTimer = setTimeout(() => {
            setConfirmed(true);
            resetTimer = setTimeout(startCycle, 2800);
          }, 500);
        }
      }, 45);
    };

    startCycle();
    return () => {
      clearInterval(typeTimer);
      clearTimeout(confirmTimer);
      clearTimeout(resetTimer);
    };
  }, []);

  return (
    <div className="relative">
      {/* Ambient glow behind card */}
      <div className="absolute -inset-6 rounded-3xl bg-primary/10 blur-3xl" />

      {/* Terminal card */}
      <div
        className="relative rounded-2xl border border-border/60 bg-card shadow-[0_24px_64px_-16px_rgba(0,0,0,0.5)]"
        style={{ boxShadow: '0 24px 64px -16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)' }}
      >
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/40 px-5 py-3.5">
          <div className="h-2.5 w-2.5 rounded-full bg-destructive/50" />
          <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/50" />
          <div className="h-2.5 w-2.5 rounded-full bg-accent/50" />
          <span className="ml-3 font-mono text-[11px] text-muted-foreground/40">
            proof_receipt.log
          </span>
        </div>

        {/* Proof data */}
        <div className="space-y-3.5 p-6 font-mono text-[13px]">
          <div className="flex items-center gap-3">
            <span className="w-[72px] flex-shrink-0 text-primary/60">sender</span>
            <span className="text-foreground/70">{SENDER_SHORT}</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="w-[72px] flex-shrink-0 text-accent/60">sha256</span>
            <span className="break-all text-foreground/70 leading-relaxed">
              {displayedHash}
              {displayedHash.length < HASH_SNIPPET.length && (
                <span className="animate-pulse opacity-80">▌</span>
              )}
              {displayedHash.length === HASH_SNIPPET.length && (
                <span className="text-muted-foreground/40">...</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-[72px] flex-shrink-0 text-muted-foreground/40">timestamp</span>
            <span className="text-foreground/60">{TIMESTAMP}</span>
          </div>

          <div className="border-t border-border/30 pt-4">
            <div className="flex items-center gap-3">
              <span className="w-[72px] flex-shrink-0 text-muted-foreground/40">status</span>
              <motion.div
                className="flex items-center gap-2"
                animate={{ opacity: confirmed ? 1 : 0.35 }}
                transition={{ duration: 0.5 }}
              >
                <motion.span
                  className="h-2 w-2 rounded-full bg-accent"
                  animate={
                    confirmed
                      ? { scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }
                      : { opacity: 0.3 }
                  }
                  transition={
                    confirmed
                      ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                      : {}
                  }
                />
                <span
                  className={
                    confirmed ? 'text-accent' : 'text-muted-foreground/40'
                  }
                >
                  {confirmed ? 'confirmed on solana devnet' : 'computing...'}
                </span>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Badge — appears when confirmed */}
        {confirmed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className="absolute -right-3 -top-3 flex items-center gap-1.5 rounded-full border border-accent/25 bg-card/90 px-3 py-1 backdrop-blur-sm shadow-sm"
          >
            <CheckCircle2 className="h-3 w-3 text-accent" />
            <span className="font-mono text-[10px] font-medium text-accent">
              tx recorded
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
});

// ── Entrance animation variants ──
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 90, damping: 18 },
  },
};

const HeroSection = () => {
  const { connected } = useWallet();
  const { setVisible } = useWalletModal();

  return (
    <section className="relative overflow-hidden min-h-[100dvh] flex items-center">
      {/* Asymmetric background blobs — weighted toward the right */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute right-0 top-0 h-[800px] w-[800px] translate-x-1/3 -translate-y-1/4 rounded-full bg-primary/[0.07] blur-[150px]" />
        <div className="absolute left-1/2 bottom-0 h-[400px] w-[600px] translate-y-1/3 -translate-x-1/4 rounded-full bg-accent/[0.04] blur-[120px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-28 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-16 md:grid-cols-[55fr_45fr]">

          {/* ── Left: content ── */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Audience badge */}
            <motion.span
              variants={itemVariants}
              className="mb-5 inline-block text-xs font-semibold uppercase tracking-widest text-primary"
            >
              Para builders y equipos Solana
            </motion.span>

            {/* Headline */}
            <motion.h1
              variants={itemVariants}
              className="font-display text-5xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-6xl lg:text-[4.5rem]"
            >
              <span className="gradient-text">Te Lo Share</span>
            </motion.h1>

            {/* Subtext */}
            <motion.p
              variants={itemVariants}
              className="mt-7 max-w-[52ch] text-lg leading-relaxed text-muted-foreground"
            >
              Comparte por link. Abre con wallet.
            </motion.p>

            {/* Description */}
            <motion.p
              variants={itemVariants}
              className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted-foreground/80"
            >
              Para builders y equipos Solana que necesitan mandar código, archivos, builds o notas sin perderlos en el chat. Crea un share, pásalo por link y deja que solo la wallet correcta lo abra.
            </motion.p>

            {/* CTAs */}
            <motion.div variants={itemVariants} className="mt-10 flex flex-wrap gap-4">
              {connected ? (
                <>
                  <Link
                    to="/create"
                    className="group inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 cubic-bezier(0.16,1,0.3,1) hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98] active:-translate-y-[1px]"
                  >
                    Crear share
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-7 py-3.5 text-sm font-medium text-muted-foreground transition-all duration-300 hover:border-foreground/20 hover:text-foreground active:scale-[0.98]"
                  >
                    Ver mis shares
                  </Link>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setVisible(true)}
                    className="group inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98] active:-translate-y-[1px]"
                  >
                    Conectar wallet
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-7 py-3.5 text-sm font-medium text-muted-foreground transition-all duration-300 hover:border-foreground/20 hover:text-foreground active:scale-[0.98]"
                  >
                    Ver cómo funciona
                  </a>
                </>
              )}
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              variants={itemVariants}
              className="mt-10 flex flex-wrap items-center gap-6"
            >
              <div className="flex items-center gap-2.5">
                <Lock className="h-3.5 w-3.5 text-primary/60" />
                <span className="text-sm text-muted-foreground/70">
                  Sin cuentas ni contraseñas. Tu wallet es la llave.
                </span>
              </div>
              <div className="h-3.5 w-px bg-border" />
              <div className="flex items-center gap-2.5">
                <Zap className="h-3.5 w-3.5 text-accent/60" />
                <span className="text-sm text-muted-foreground/70">
                  Links listos en segundos
                </span>
              </div>
              <div className="h-3.5 w-px bg-border" />
              <span className="text-xs text-muted-foreground/40">
                Y cuando importa dejar constancia, cada share también guarda sus detalles.
              </span>
            </motion.div>
          </motion.div>

          {/* ── Right: animated proof terminal ── */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 55, damping: 18, delay: 0.35 }}
            className="hidden md:block"
          >
            <ProofTerminal />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
