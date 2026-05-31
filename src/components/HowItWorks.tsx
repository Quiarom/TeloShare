import { useState, useEffect, useCallback, memo } from 'react';
import { Upload, Lock, Key, FileText, Check, Copy, Link2, Mail, ExternalLink, Shield, Code } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AUTO_ADVANCE_MS = 5800;
const DEMO_URL = 'te-lo-share.app/s/xK9m2p';
const DEMO_SNIPPET = `const entrega = {
  archivo: "pitch-final.pdf",
  equipo: "Vibe Bootcamp"
};`;

type AccessMode = 'public' | 'wallet' | 'email';

const CreateShareDemo = memo(function CreateShareDemo() {
  const [chars, setChars] = useState(0);
  const [showUrl, setShowUrl] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setChars(0);
    setShowUrl(false);
    setCopied(false);

    let copiedTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;

    const typeInterval = setInterval(() => {
      setChars((count) => {
        if (count >= DEMO_SNIPPET.length) {
          clearInterval(typeInterval);
          showTimer = setTimeout(() => {
            setShowUrl(true);
            copiedTimer = setTimeout(() => setCopied(true), 700);
          }, 500);
          return count;
        }
        return count + 1;
      });
    }, 30);

    return () => {
      clearInterval(typeInterval);
      if (showTimer) clearTimeout(showTimer);
      if (copiedTimer) clearTimeout(copiedTimer);
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="rounded-xl border border-border bg-background p-4">
        <div className="mb-3 flex items-center gap-2">
          <Code className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span className="text-xs font-medium text-muted-foreground">Contenido</span>
        </div>
        <pre className="min-h-[88px] whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-foreground/90">
          {DEMO_SNIPPET.slice(0, chars)}
          {chars < DEMO_SNIPPET.length && <span className="animate-pulse opacity-70">▌</span>}
        </pre>
      </div>

      <button type="button" className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
        Crear share
      </button>

      <AnimatePresence>
        {showUrl && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-3"
          >
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
              Link listo
            </p>
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-mono text-sm text-foreground/90">{DEMO_URL}</span>
              {copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const ACCESS_MODES: { id: AccessMode; label: string; Icon: typeof Link2 }[] = [
  { id: 'public', label: 'Público', Icon: Link2 },
  { id: 'wallet', label: 'Wallet', Icon: Lock },
  { id: 'email', label: 'Email', Icon: Mail },
];

const AccessDemo = memo(function AccessDemo() {
  const [active, setActive] = useState<AccessMode>('public');

  useEffect(() => {
    setActive('public');
    const wTimer = setTimeout(() => setActive('wallet'), 1500);
    const eTimer = setTimeout(() => setActive('email'), 3200);
    return () => { clearTimeout(wTimer); clearTimeout(eTimer); };
  }, []);

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="grid grid-cols-3 gap-2">
        {ACCESS_MODES.map(({ id, label, Icon }) => {
          const selected = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-4 transition-colors ${
                selected ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-secondary'
              }`}
            >
              <Icon className={`h-4 w-4 ${selected ? 'text-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
              <span className={`text-xs font-medium ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {active === 'public' && (
          <motion.div key="public" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="rounded-xl border border-border bg-background px-4 py-3.5">
            <p className="text-xs font-semibold text-muted-foreground">Acceso público</p>
            <p className="mt-2 font-mono text-sm text-foreground/90">{DEMO_URL}</p>
            <p className="mt-2 text-xs text-muted-foreground">Cualquiera con el link puede verlo.</p>
          </motion.div>
        )}
        {active === 'wallet' && (
          <motion.div key="wallet" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="rounded-xl border border-primary/40 bg-primary/5 px-4 py-3.5">
            <p className="text-xs font-semibold text-primary">Wallet permitida</p>
            <p className="mt-2 font-mono text-sm text-foreground/90">7xKX…m9Dp</p>
            <p className="mt-2 text-xs text-muted-foreground">Si no coincide, no entra.</p>
          </motion.div>
        )}
        {active === 'email' && (
          <motion.div key="email" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="rounded-xl border border-accent/40 bg-accent/5 px-4 py-3.5">
            <p className="text-xs font-semibold text-accent">Email permitido</p>
            <p className="mt-2 font-mono text-sm text-foreground/90">equipo@demo.dev</p>
            <p className="mt-2 text-xs text-muted-foreground">Útil cuando el flujo lo necesita.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const OpenDemo = memo(function OpenDemo() {
  const [step, setStep] = useState<'blocked' | 'connecting' | 'open'>('blocked');

  useEffect(() => {
    setStep('blocked');
    const t1 = setTimeout(() => setStep('connecting'), 1100);
    const t2 = setTimeout(() => setStep('open'), 2300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 p-6 text-center">
      <AnimatePresence mode="wait">
        {step === 'blocked' && (
          <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
              <Key className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Wallet requerida</p>
              <p className="mt-1 max-w-[28ch] text-xs leading-5 text-muted-foreground">Conecta la wallet correcta para abrir este share.</p>
            </div>
          </motion.div>
        )}
        {step === 'connecting' && (
          <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <p className="text-xs text-muted-foreground">Conectando…</p>
          </motion.div>
        )}
        {step === 'open' && (
          <motion.div key="o" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }} className="w-full max-w-sm space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
              <Check className="h-4 w-4 text-accent" aria-hidden="true" />
              <span className="font-mono text-xs text-accent">7xKX…m9Dp</span>
            </div>
            <div className="rounded-xl border border-border bg-background p-4 text-left">
              <p className="text-sm font-semibold text-foreground">pitch-final.pdf</p>
              <p className="mt-1 text-xs text-muted-foreground">Archivo abierto con wallet correcta.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const DetailsDemo = memo(function DetailsDemo() {
  const fields = [
    { label: 'Remitente', value: '9tQ2…A41x' },
    { label: 'Destinatario', value: '7xKX…m9Dp' },
    { label: 'Estado', value: 'abierto', accent: true },
    { label: 'Huella', value: 'b4f1c8a9…', mono: true },
  ];

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="rounded-xl border border-border bg-background">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <FileText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground">Detalles del share</span>
        </div>
        <div className="divide-y divide-border/60">
          {fields.map(({ label, value, accent, mono }) => (
            <div key={label} className="flex items-center justify-between px-4 py-3">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className={`text-sm ${mono ? 'font-mono text-foreground/90' : accent ? 'font-semibold text-accent' : 'text-foreground/90'}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-border bg-secondary/40 px-4 py-3">
        <Shield className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-accent" aria-hidden="true" />
        <p className="text-xs leading-5 text-muted-foreground">La prueba en Solana aparece solo cuando está disponible. El valor principal sigue siendo el link con acceso.</p>
      </div>
    </div>
  );
});

const steps = [
  { id: 'create', number: '01', icon: Upload, title: 'Creas un share.', description: 'Pega texto, sube una imagen o adjunta un archivo. Te Lo Share lo convierte en un link limpio para mandar donde quieras.', Demo: CreateShareDemo },
  { id: 'access', number: '02', icon: Lock, title: 'Decides quién lo abre.', description: 'Déjalo público si es algo rápido. O bloquéalo para una wallet específica si el acceso importa.', Demo: AccessDemo },
  { id: 'open', number: '03', icon: Key, title: 'Sin cuentas raras.', description: 'La wallet funciona como llave. Conectas, abres y sigues.', Demo: OpenDemo },
  { id: 'details', number: '04', icon: FileText, title: 'Quedan los detalles.', description: 'Cada share muestra remitente, destinatario, fecha, estado, huella y prueba en Solana cuando esté disponible.', Demo: DetailsDemo },
];

const HowItWorks = () => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleSelect = useCallback((index: number) => {
    setActive(index);
    setProgress(0);
  }, []);

  useEffect(() => {
    if (paused) return;
    const tick = 50;
    const total = AUTO_ADVANCE_MS / tick;
    let frame = 0;

    const id = setInterval(() => {
      frame += 1;
      setProgress((frame / total) * 100);
      if (frame >= total) {
        frame = 0;
        setActive((index) => (index + 1) % steps.length);
        setProgress(0);
      }
    }, tick);

    return () => clearInterval(id);
  }, [paused, active]);

  const ActiveDemo = steps[active].Demo;

  return (
    <section id="how-it-works" className="relative border-t border-border">
      <div className="mx-auto max-w-[1480px] px-6 py-24 lg:px-10 lg:py-32">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mb-16 max-w-3xl"
        >
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">Cómo funciona</p>
          <h2 className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
            De archivo regado a link claro.
          </h2>
          <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-muted-foreground">
            Mandas cosas por WhatsApp, Telegram, Discord o DM. Después nadie sabe cuál era el link bueno. Te Lo Share ordena ese flujo en cuatro pasos.
          </p>
        </motion.div>

        <div
          className="grid grid-cols-1 gap-8 lg:grid-cols-[0.85fr_1.15fr]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="flex flex-col gap-3">
            {steps.map((step, index) => {
              const selected = active === index;
              const Icon = step.icon;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleSelect(index)}
                  className={`group relative overflow-hidden rounded-2xl border px-6 py-5 text-left transition-colors ${
                    selected ? 'border-primary/50 bg-card' : 'border-border bg-card/40 hover:bg-card'
                  }`}
                >
                  <div className="flex items-start gap-5">
                    <span className={`text-sm font-semibold ${selected ? 'text-primary' : 'text-muted-foreground/50'}`}>
                      {step.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-center gap-2">
                        <Icon className={`h-4 w-4 ${selected ? 'text-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
                        <span className={`text-base font-semibold ${selected ? 'text-foreground' : 'text-foreground/70'}`}>
                          {step.title}
                        </span>
                      </div>
                      <AnimatePresence initial={false}>
                        {selected && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden text-sm leading-6 text-muted-foreground"
                          >
                            {step.description}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  {selected && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden bg-border">
                      <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="surface-card sticky top-24 self-start overflow-hidden rounded-2xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={steps[active].id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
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
