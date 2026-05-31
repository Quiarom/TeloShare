import { useState, useEffect, useCallback, memo } from 'react';
import { Upload, Lock, Key, Shield, Code, FileText, Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AUTO_ADVANCE_MS = 5000;

// ── Isolated demo panels — never cause parent re-renders ──────────────────

const DEMO_URL = 'te-lo-share.app/s/xK9m2p';

const CreateDemo = memo(function CreateDemo() {
  const [chars, setChars] = useState(0);
  const [showUrl, setShowUrl] = useState(false);
  const [urlChars, setUrlChars] = useState(0);
  const [copied, setCopied] = useState(false);
  const snippet = `function saludar(nombre) {\n  return "Hola, " + nombre;\n}`;

  useEffect(() => {
    setChars(0);
    setShowUrl(false);
    setUrlChars(0);
    setCopied(false);

    // Type the snippet at relaxed pace
    const typeInterval = setInterval(() => {
      setChars((c) => {
        if (c >= snippet.length) {
          clearInterval(typeInterval);
          // After snippet is done, wait then show URL
          setTimeout(() => {
            setShowUrl(true);
            let u = 0;
            const urlInterval = setInterval(() => {
              u++;
              setUrlChars(u);
              if (u >= DEMO_URL.length) {
                clearInterval(urlInterval);
                // Auto-copy flash after URL finishes
                setTimeout(() => setCopied(true), 600);
              }
            }, 40);
          }, 700);
          return c;
        }
        return c + 1;
      });
    }, 45);

    return () => clearInterval(typeInterval);
  }, []);

  return (
    <div className="flex flex-col gap-3 p-6">
      {/* Code textarea mock */}
      <div className="rounded-xl border border-border bg-card/60 p-4">
        <div className="mb-2 flex items-center gap-2">
          <Code className="h-3.5 w-3.5 text-primary/60" />
          <span className="font-mono text-[11px] text-muted-foreground/50">código</span>
        </div>
        <pre className="min-h-[64px] font-mono text-[12px] leading-relaxed text-foreground/80 whitespace-pre-wrap break-all">
          {snippet.slice(0, chars)}
          {chars < snippet.length && (
            <span className="animate-pulse opacity-80">▌</span>
          )}
        </pre>
      </div>

      {/* Upload row */}
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/60 px-4 py-2.5 text-xs text-muted-foreground/40">
        <Upload className="h-3.5 w-3.5" />
        Adjuntar archivo o imagen
      </div>

      {/* Create button — pulses when snippet done */}
      <motion.button
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        animate={chars >= snippet.length && !showUrl ? { scale: [1, 1.03, 1] } : {}}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        Crear share
      </motion.button>

      {/* Generated URL — appears after button */}
      <AnimatePresence>
        {showUrl && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            className="rounded-xl border border-accent/25 bg-accent/5 px-4 py-3"
          >
            <p className="mb-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/50">
              Enlace del share
            </p>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[12px] text-accent">
                {DEMO_URL.slice(0, urlChars)}
                {urlChars < DEMO_URL.length && (
                  <span className="animate-pulse opacity-80">▌</span>
                )}
              </span>
              <motion.div
                animate={copied ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.3 }}
              >
                {copied
                  ? <Check className="h-3.5 w-3.5 text-accent" />
                  : <Copy className="h-3.5 w-3.5 text-muted-foreground/40" />}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

type AccessMode = 'public' | 'wallet' | 'email';

const ACCESS_MODES: { id: AccessMode; label: string; Icon: typeof ExternalLink }[] = [
  { id: 'public', label: 'Link público', Icon: ExternalLink },
  { id: 'wallet', label: 'Solo con wallet', Icon: Lock },
  { id: 'email', label: 'Solo con email', Icon: Mail },
];

const AccessDemo = memo(function AccessDemo() {
  const [active, setActive] = useState<AccessMode>('public');

  useEffect(() => {
    setActive('public');
    const t1 = setTimeout(() => setActive('wallet'), 1400);
    const t2 = setTimeout(() => setActive('email'), 2900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="flex flex-col gap-3 p-6">
      <div className="grid grid-cols-3 gap-2">
        {ACCESS_MODES.map(({ id, label, Icon }) => (
          <motion.button
            key={id}
            onClick={() => setActive(id)}
            animate={{
              borderColor: active === id ? 'rgb(var(--primary) / 0.6)' : 'rgb(var(--border) / 1)',
              backgroundColor: active === id ? 'rgb(var(--primary) / 0.06)' : 'transparent',
            }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center"
          >
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span className="text-[10px] font-medium text-foreground/80 leading-tight">{label}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {active === 'public' && (
          <motion.div
            key="public-info"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-border/60 bg-card/50 px-4 py-3"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <ExternalLink className="h-3.5 w-3.5 text-primary/60" />
              <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Acceso público</p>
            </div>
            <p className="font-mono text-[11px] text-accent/80">te-lo-share.app/s/xK9m2p</p>
            <p className="mt-2 text-[10px] text-muted-foreground/60">Cualquiera con el link puede verlo.</p>
          </motion.div>
        )}
        {active === 'wallet' && (
          <motion.div
            key="wallet-input"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-border/60 bg-card/50 px-4 py-3"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <Lock className="h-3.5 w-3.5 text-primary/60" />
              <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Dirección de la wallet</p>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground/60">7xKX...m9Dp</p>
            <p className="mt-2 text-[10px] text-primary/60">Solo esta wallet podrá abrir el share.</p>
          </motion.div>
        )}
        {active === 'email' && (
          <motion.div
            key="email-input"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-border/60 bg-card/50 px-4 py-3"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <Mail className="h-3.5 w-3.5 text-primary/60" />
              <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Correo electrónico</p>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground/60">contacto@ejemplo.com</p>
            <p className="mt-2 text-[10px] text-primary/60">Solo este correo podrá abrir el share.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const OpenDemo = memo(function OpenDemo() {
  const [step, setStep] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  useEffect(() => {
    setStep('disconnected');
    const t1 = setTimeout(() => setStep('connecting'), 900);
    const t2 = setTimeout(() => setStep('connected'), 2000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 min-h-[260px]">
      <AnimatePresence mode="wait">
        {step === 'disconnected' && (
          <motion.div
            key="disc"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
              <Key className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Conecta tu wallet para abrir este share.</p>
            <div className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground">
              Conectar wallet
            </div>
          </motion.div>
        )}
        {step === 'connecting' && (
          <motion.div
            key="conn"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <p className="text-xs text-muted-foreground">Conectando...</p>
          </motion.div>
        )}
        {step === 'connected' && (
          <motion.div
            key="open"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="flex w-full flex-col items-center gap-3"
          >
            <div className="flex w-full items-center gap-2 rounded-xl border border-accent/20 bg-accent/5 px-4 py-2.5">
              <Check className="h-4 w-4 text-accent" />
              <span className="font-mono text-xs text-accent">7xKX...m9Dp</span>
            </div>
            <button className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
              Abrir share
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const DetailsDemo = memo(function DetailsDemo() {
  const fields = [
    { label: 'Remitente', value: '7xKX...m9Dp' },
    { label: 'Destinatario', value: 'BkiQ...K274' },
    { label: 'Estado', value: 'abierto', accent: true },
    { label: 'Huella', value: 'e3b0c442...', mono: true },
  ];
  return (
    <div className="flex flex-col gap-2 p-6">
      <div className="mb-1 flex items-center gap-2">
        <Shield className="h-4 w-4 text-accent" />
        <span className="text-xs font-medium text-accent">Prueba registrada en Solana.</span>
      </div>
      <div className="divide-y divide-border/30 rounded-xl border border-border bg-card/60">
        {fields.map(({ label, value, accent, mono }) => (
          <div key={label} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[11px] text-muted-foreground/60">{label}</span>
            <span className={`text-[11px] ${mono ? 'font-mono text-primary/70' : accent ? 'font-medium text-accent' : 'text-foreground/70'}`}>
              {value}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 pt-1">
        <ExternalLink className="h-3 w-3 text-muted-foreground/40" />
        <span className="text-[10px] text-muted-foreground/40">explorer.solana.com</span>
      </div>
    </div>
  );
});

// ── Steps data ────────────────────────────────────────────────────────────

const steps = [
  {
    id: 'create',
    number: '01',
    icon: Upload,
    title: 'Los equipos comparten todo por chat.',
    description: 'Mandas un snippet por Discord. Un PDF por Telegram. Una captura por WhatsApp. Un build por Drive. Después nadie sabe cuál era el link bueno.',
    Demo: CreateDemo,
  },
  {
    id: 'access',
    number: '02',
    icon: Lock,
    title: 'Crea un share para tu equipo.',
    description: 'Pega código, sube una imagen o adjunta un archivo. Te Lo Share lo convierte en un link limpio para mandar donde ya estás hablando.',
    Demo: AccessDemo,
  },
  {
    id: 'open',
    number: '03',
    icon: Key,
    title: 'Que lo abra la wallet correcta.',
    description: 'Hazlo público si es algo rápido. O bloquéalo para una wallet específica. Si la wallet no coincide, no entra.',
    Demo: OpenDemo,
  },
  {
    id: 'details',
    number: '04',
    icon: FileText,
    title: 'Pensado para builders Solana.',
    description: 'Úsalo en hackathons, comunidades Web3, equipos pequeños y proyectos donde la wallet ya es parte del flujo.',
    Demo: DetailsDemo,
  },
];

// ── Main component ────────────────────────────────────────────────────────

const HowItWorks = () => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const advance = useCallback(() => {
    setActive((i) => (i + 1) % steps.length);
    setProgress(0);
  }, []);

  // Auto-advance ticker
  useEffect(() => {
    if (paused) return;
    const tick = 50; // ms
    const steps_count = AUTO_ADVANCE_MS / tick;
    let frame = 0;

    const id = setInterval(() => {
      frame++;
      setProgress((frame / steps_count) * 100);
      if (frame >= steps_count) {
        frame = 0;
        setActive((i) => (i + 1) % steps.length);
        setProgress(0);
      }
    }, tick);

    return () => clearInterval(id);
  }, [paused, active]);

  const handleSelect = (i: number) => {
    setActive(i);
    setProgress(0);
  };

  const ActiveDemo = steps[active].Demo;

  return (
    <section id="how-it-works" className="relative border-t border-border/30">
      <div className="mx-auto max-w-7xl px-4 py-32 sm:px-6 lg:px-8">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
          className="mb-16"
        >
          <span className="mb-4 inline-block text-xs font-semibold uppercase tracking-widest text-primary">
            Cómo funciona
          </span>
          <h2 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Para builders que comparten en serio.
          </h2>
          <p className="mt-4 max-w-[55ch] text-lg text-muted-foreground">
            Sin perder links en el chat ni depender de herramientas que no entienden de wallets.
          </p>
        </motion.div>

        {/* Tabs + Demo grid */}
        <div
          className="grid grid-cols-1 gap-10 md:grid-cols-[1fr_1.2fr]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Left — tab list */}
          <div className="flex flex-col gap-1">
            {steps.map((step, i) => {
              const isActive = active === i;
              const Icon = step.icon;
              return (
                <button
                  key={step.id}
                  onClick={() => handleSelect(i)}
                  className={`group relative flex items-start gap-4 rounded-xl px-5 py-5 text-left transition-colors duration-200 ${
                    isActive
                      ? 'bg-card border border-border/60'
                      : 'hover:bg-card/50'
                  }`}
                >
                  {/* Step number */}
                  <span className={`w-8 flex-shrink-0 font-mono text-xs font-bold leading-none transition-colors ${isActive ? 'text-primary/70' : 'text-foreground/20 group-hover:text-foreground/30'}`}>
                    {step.number}
                  </span>

                  {/* Icon + text */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={`h-4 w-4 flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground/40 group-hover:text-muted-foreground/70'}`} />
                      <span className={`text-base font-semibold transition-colors ${isActive ? 'text-foreground' : 'text-foreground/50 group-hover:text-foreground/70'}`}>
                        {step.title}
                      </span>
                    </div>
                    <AnimatePresence>
                      {isActive && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="text-sm leading-relaxed text-muted-foreground overflow-hidden"
                        >
                          {step.description}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Progress bar — active tab only */}
                  {isActive && (
                    <div className="absolute bottom-0 left-5 right-5 h-[2px] rounded-full bg-border/40 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right — demo panel */}
          <div className="sticky top-24 self-start rounded-2xl border border-border/60 bg-card/40 overflow-hidden min-h-[380px]">
            {/* Mock window chrome */}
            <div className="flex items-center gap-1.5 border-b border-border/40 bg-card/60 px-4 py-3">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive/30" />
              <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/30" />
              <div className="h-2.5 w-2.5 rounded-full bg-accent/30" />
              <span className="ml-3 font-mono text-[10px] text-muted-foreground/30">
                te-lo-share.app
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                <ActiveDemo />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
