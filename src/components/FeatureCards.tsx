import { motion } from 'framer-motion';
import { Code2, FileImage, LockKeyhole, ReceiptText, Send } from 'lucide-react';

const useCases = [
  { title: 'Hackathons', text: 'Pitch, build, capturas y links en un solo share.' },
  { title: 'Snippets', text: 'Código, ABI o config listos para pegar en chat.' },
  { title: 'Assets de demo', text: 'Imágenes, PDFs y archivos chicos sin perder contexto.' },
  { title: 'Entrega freelance', text: 'Archivo final con acceso claro y detalles del envío.' },
  { title: 'Comunidades', text: 'Material público o restringido cuando la wallet importa.' },
];

const fileTypes = [
  { icon: Code2, label: 'Código', value: 'snippet.ts' },
  { icon: FileImage, label: 'Imagen', value: 'mockup.png' },
  { icon: Send, label: 'Archivo', value: 'pitch.pdf' },
];

const FeatureCards = () => {
  return (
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
              Un link. Dos formas de abrirlo.
            </h2>
          </div>
          <p className="max-w-[58ch] text-lg leading-relaxed text-muted-foreground lg:pt-10">
            Lo que se vende no es "blockchain". Es control: mandar algo rápido, decidir acceso y tener detalles si después hacen falta.
          </p>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-12">
          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Qué compartes</p>
            <div className="mt-6 grid gap-3">
              {fileTypes.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15">
                      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                    </div>
                    <span className="truncate text-sm font-medium text-foreground">{value}</span>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Quién entra</p>
            <div className="mt-6 space-y-3">
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <LockKeyhole className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="text-sm font-semibold text-foreground">Wallet gate</span>
                </div>
                <div className="rounded-lg bg-background px-3 py-2 font-mono text-xs text-primary">
                  allow: 7xKX…m9Dp
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">Si no coincide, ve bloqueo. Si coincide, abre.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Público</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">Link abierto</p>
                </div>
                <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">Privado</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">Wallet llave</p>
                </div>
              </div>
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.42, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="surface-card rounded-2xl p-6 lg:col-span-3"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Qué queda</p>
            <div className="mt-6 rounded-xl border border-border bg-background p-4">
              <ReceiptText className="mb-4 h-5 w-5 text-primary" aria-hidden="true" />
              <div className="space-y-3 text-xs">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Sender</span><span className="font-mono text-foreground">9tQ2…A41x</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Status</span><span className="font-semibold text-accent">opened</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Hash</span><span className="font-mono text-foreground">b4f1c8…</span></div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">Recibo y prueba en Solana son respaldo, no fricción.</p>
          </motion.article>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 grid gap-4 md:grid-cols-3 lg:grid-cols-5"
        >
          {useCases.map((item) => (
            <article key={item.title} className="surface-card rounded-2xl p-5 transition-colors hover:border-primary/50">
              <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default FeatureCards;
