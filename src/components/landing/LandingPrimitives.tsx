import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, Link2, FileText } from 'lucide-react';

export function PrimaryLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 active:scale-[0.98]"
    >
      {children}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function SecondaryLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-6 py-3.5 text-sm font-semibold text-foreground transition-colors duration-200 hover:border-primary/60 hover:bg-secondary active:scale-[0.98]"
    >
      {children}
    </Link>
  );
}

export function SharePreviewCard() {
  const fields = [
    { label: 'Tipo', value: 'archivo' },
    { label: 'Acceso', value: 'wallet', accent: true },
    { label: 'Destinatario', value: '7xKX…m9Dp', mono: true },
    { label: 'Estado', value: 'listo' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="surface-card relative overflow-hidden rounded-2xl"
    >
      <div className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">pitch-final.pdf</p>
            <p className="text-xs text-muted-foreground">Hackathon · entrega</p>
          </div>
          <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-accent">
            wallet
          </span>
        </div>
      </div>

      <div className="divide-y divide-border/60">
        {fields.map(({ label, value, accent, mono }) => (
          <div key={label} className="flex items-center justify-between gap-4 px-6 py-3.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span
              className={`text-sm ${mono ? 'font-mono' : ''} ${
                accent ? 'font-semibold text-accent' : 'text-foreground/90'
              }`}
            >
              {value}
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-border bg-secondary/40 px-6 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Link2 className="h-3.5 w-3.5 flex-shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-mono text-xs text-foreground/80">
              te-lo-share.app/s/xK9m2p
            </span>
          </div>
          <Lock className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
      </div>
    </motion.div>
  );
}
