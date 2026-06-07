import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Link2,
  Check,
  Copy,
  Key,
  Upload,
  FileText,
  TerminalSquare,
  Users,
  Target,
  Zap,
  Rocket,
  Clock,
  Shield,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { PrimaryLink } from '@/components/landing/LandingPrimitives';

// ─── Mini Demo ────────────────────────────────────────────────────────────────

const DEMO_SNIPPET = `const share = {
  archivo: "pitch-final.pdf",
  acceso:  "wallet",
  para:    "7xKX…m9Dp",
};`;
const DEMO_URL = 'te-lo-share.app/s/xK9m2p';

type DemoStep = 'write' | 'access' | 'link' | 'open';

function MiniDemo() {
  const [step, setStep] = useState<DemoStep>('write');
  const [chars, setChars] = useState(0);
  const [accessMode, setAccessMode] = useState<'public' | 'wallet'>('wallet');
  const [copied, setCopied] = useState(false);
  const [walletState, setWalletState] = useState<'idle' | 'connecting' | 'verified'>('idle');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    setChars(0);
    setCopied(false);
    setWalletState('idle');

    if (step === 'write') {
      let count = 0;
      const iv = setInterval(() => {
        count++;
        setChars(count);
        if (count >= DEMO_SNIPPET.length) {
          clearInterval(iv);
          timers.push(setTimeout(() => setStep('access'), 900));
        }
      }, 26);
      return () => {
        clearInterval(iv);
        timers.forEach(clearTimeout);
      };
    }
    if (step === 'access') timers.push(setTimeout(() => setStep('link'), 2000));
    if (step === 'link') {
      timers.push(setTimeout(() => setCopied(true), 550));
      timers.push(setTimeout(() => setStep('open'), 2400));
    }
    if (step === 'open') {
      timers.push(setTimeout(() => setWalletState('connecting'), 500));
      timers.push(setTimeout(() => setWalletState('verified'), 1700));
      timers.push(setTimeout(() => setStep('write'), 4000));
    }
    return () => timers.forEach(clearTimeout);
  }, [step]);

  const stepLabels: Record<DemoStep, string> = {
    write: 'Contenido',
    access: 'Acceso',
    link: 'Link',
    open: 'Abrís',
  };

  return (
    <div className="surface-card overflow-hidden rounded-2xl">
      <div className="flex border-b border-border">
        {(['write', 'access', 'link', 'open'] as DemoStep[]).map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => setStep(s)}
            className={`flex-1 px-3 py-3.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
              step === s
                ? 'border-b-2 border-primary bg-primary/10 text-primary'
                : 'text-muted-foreground/50 hover:text-muted-foreground'
            }`}
          >
            {i + 1}. {stepLabels[s]}
          </button>
        ))}
      </div>

      <div className="min-h-[220px] p-6">
        <AnimatePresence mode="wait">
          {step === 'write' && (
            <motion.div key="write" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <div className="mb-3 flex items-center gap-2">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pegás tu contenido</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <pre className="min-h-[90px] whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-foreground/90">
                  {DEMO_SNIPPET.slice(0, chars)}
                  {chars < DEMO_SNIPPET.length && <span className="animate-pulse opacity-70">▌</span>}
                </pre>
              </div>
            </motion.div>
          )}

          {step === 'access' && (
            <motion.div key="access" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <div className="mb-3 flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Decidís quién entra</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['public', 'wallet'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAccessMode(mode)}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                      accessMode === mode ? 'border-primary bg-primary/10' : 'border-border bg-background hover:bg-secondary'
                    }`}
                  >
                    {mode === 'public'
                      ? <Link2 className="h-4 w-4 text-muted-foreground" />
                      : <Lock className={`h-4 w-4 ${accessMode === 'wallet' ? 'text-primary' : 'text-muted-foreground'}`} />
                    }
                    <span className="text-sm font-semibold text-foreground">{mode === 'public' ? 'Público' : 'Wallet'}</span>
                  </button>
                ))}
              </div>
              {accessMode === 'wallet' && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
                  <p className="font-mono text-xs text-primary">allow: 7xKX…m9Dp</p>
                  <p className="mt-1 text-xs text-muted-foreground">Si no coincide, no entra.</p>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === 'link' && (
            <motion.div key="link" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-accent">Link listo</p>
              <div className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate font-mono text-sm text-foreground/90">{DEMO_URL}</span>
                  {copied ? <Check className="h-4 w-4 flex-shrink-0 text-accent" /> : <Copy className="h-4 w-4 flex-shrink-0 text-muted-foreground" />}
                </div>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">Mandalo por donde quieras. El acceso ya está configurado.</p>
            </motion.div>
          )}

          {step === 'open' && (
            <motion.div key="open" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <div className="mb-3 flex items-center gap-2">
                <Key className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">El destinatario abre</p>
              </div>
              <AnimatePresence mode="wait">
                {walletState === 'idle' && (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center gap-3 py-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
                      <Key className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">Wallet requerida</p>
                    <p className="text-xs text-muted-foreground">Conectá para abrir este share.</p>
                  </motion.div>
                )}
                {walletState === 'connecting' && (
                  <motion.div key="conn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-6">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                    <p className="text-xs text-muted-foreground">Verificando wallet…</p>
                  </motion.div>
                )}
                {walletState === 'verified' && (
                  <motion.div key="verified" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.24 }} className="space-y-3">
                    <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
                      <Check className="h-4 w-4 text-accent" />
                      <span className="font-mono text-xs text-accent">7xKX…m9Dp — verificada</span>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold text-foreground">pitch-final.pdf</p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">Abierto con la wallet correcta.</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const audiences = [
  { label: 'Hackathons', text: 'Pitch, build y links en un solo share.' },
  { label: 'Snippets', text: 'Código, ABI o config listos para pegar.' },
  { label: 'Entrega freelance', text: 'Archivo final con acceso claro.' },
  { label: 'Comunidades', text: 'Material público o restringido por wallet.' },
];

const bottomCards = [
  {
    icon: Zap,
    label: '¿Cuál es la versión mínima?',
    text: 'Crear share · elegir acceso público o wallet · abrir con verificación · recibo con huella SHA-256.',
  },
  {
    icon: Clock,
    label: 'Estado actual',
    text: 'MVP en desarrollo — hackathon Colosseum 2025.',
  },
  {
    icon: Rocket,
    label: 'Próximos pasos',
    text: 'Prueba on-chain en Solana, expiración de links, gate por email, más tipos de archivo.',
  },
  {
    icon: Users,
    label: 'Equipo / roles',
    text: '— Por completar —',
    placeholder: true,
  },
];

const Docs = () => (
  <Layout>

    {/* ── 01 Hero — nombre + qué construimos ── */}
    <section className="relative bg-background">
      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-[1480px] items-center gap-16 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="text-xs font-medium text-muted-foreground">Sobre el proyecto</span>
          </div>

          <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-0.04em] text-foreground sm:text-6xl lg:text-7xl">
            Te Lo Share.
            <br />
            <span className="text-primary">Lo que hay detrás.</span>
          </h1>

          <p className="mt-7 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">
            Texto, código, imágenes y archivos convertidos en un link limpio.{' '}
            <strong className="font-semibold text-foreground">Público cuando alcanza</strong>, bloqueado por wallet cuando importa quién entra. Sin cuentas, sin fricción.
          </p>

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

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Demo en vivo
          </p>
          <MiniDemo />
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Avanza automáticamente · Hacé click en las pestañas
          </p>
        </motion.div>
      </div>
    </section>

    {/* ── 02 Producto — para quién / problema / acción ── */}
    <section className="relative border-t border-border bg-background">
      <div className="mx-auto max-w-[1480px] px-6 py-24 lg:px-10 lg:py-32">

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mb-16 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]"
        >
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">Producto</p>
            <h2 className="max-w-[14ch] font-display text-4xl font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
              Para quién. Por qué. Cómo.
            </h2>
          </div>
          <p className="max-w-[58ch] text-lg leading-relaxed text-muted-foreground lg:pt-10">
            Lo que se vende no es "blockchain". Es control: mandar algo rápido, decidir acceso y tener detalles si después hacen falta.
          </p>
        </motion.div>

        {/* Featured row */}
        <div className="grid gap-4 lg:grid-cols-12">

          {/* ¿Para quién es? */}
          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-5"
          >
            <div className="mb-2 flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-primary" />
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">¿Para quién es?</p>
            </div>
            <div className="mt-6 grid gap-3">
              {audiences.map(({ label, text }) => (
                <div key={label} className="flex items-start gap-4 rounded-xl border border-border bg-background px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.article>

          {/* ¿Qué problema resuelve? */}
          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-4"
          >
            <div className="mb-2 flex items-center gap-2">
              <Target className="h-3.5 w-3.5 text-primary" />
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">¿Qué problema resuelve?</p>
            </div>
            <div className="mt-6 space-y-3">
              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-xs font-semibold text-muted-foreground">Antes</p>
                <div className="mt-3 space-y-2">
                  {['WhatsApp', 'Telegram', 'Discord', 'DM'].map((ch) => (
                    <div key={ch} className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2">
                      <span className="text-xs text-muted-foreground">{ch}</span>
                      <span className="font-mono text-[10px] text-muted-foreground/50">link-v3-final2.pdf</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
                <p className="text-xs font-semibold text-accent">Después</p>
                <p className="mt-2 font-mono text-sm text-foreground/90">{DEMO_URL}</p>
                <p className="mt-2 text-xs text-muted-foreground">Un link. Control claro.</p>
              </div>
            </div>
          </motion.article>

          {/* Acción principal */}
          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-3"
          >
            <div className="mb-2 flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Acción principal</p>
            </div>
            <div className="mt-6 rounded-xl border border-border bg-background p-4">
              <TerminalSquare className="mb-4 h-5 w-5 text-primary" />
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" /><span className="text-foreground/80">Crear share</span></div>
                <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary/50" /><span className="text-muted-foreground">Elegir acceso</span></div>
                <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" /><span className="text-muted-foreground">Copiar link</span></div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">Tres pasos. Menos de un minuto.</p>
          </motion.article>
        </div>

        {/* Bottom cards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        >
          {bottomCards.map(({ icon: Icon, label, text, placeholder }) => (
            <article
              key={label}
              className="surface-card rounded-2xl p-5 transition-colors hover:border-primary/50"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</h3>
              <p className={`mt-2 text-sm leading-5 ${placeholder ? 'italic text-muted-foreground/40' : 'text-foreground/90'}`}>
                {text}
              </p>
            </article>
          ))}
        </motion.div>
      </div>
    </section>

    {/* ── CTA ── */}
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
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">Probalo ahora</p>
            <h2 className="max-w-[16ch] font-display text-3xl font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
              Manda el próximo link con control.
            </h2>
            <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-muted-foreground">
              Conectá tu wallet y creá el primer share en menos de un minuto. Sin cuenta, sin email, sin fricción.
            </p>
          </div>

          <div className="flex flex-col justify-between gap-6">
            <ul className="space-y-3">
              {['Crear share', 'Elegir público o wallet', 'Copiar link'].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/20">
                    <Check className="h-3 w-3 text-accent" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <PrimaryLink to="/create">Crear share</PrimaryLink>
          </div>
        </motion.div>
      </div>
    </section>

  </Layout>
);

export default Docs;
