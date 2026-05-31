import { Link2, Key, Fingerprint, Shield, FileText, Users, Code, Image, Package, MessageSquare, Inbox } from 'lucide-react';
import { motion } from 'framer-motion';

const useCases = [
  {
    icon: Code,
    title: 'Snippets de código',
    description: 'Pega un snippet y compártelo con una wallet específica.',
    span: 1,
  },
  {
    icon: Package,
    title: 'Assets de hackathon',
    description: 'Manda capturas, logos, PDFs o builds sin perderlos en el chat.',
    span: 2,
  },
  {
    icon: Users,
    title: 'Entregas internas',
    description: 'Comparte archivos con tu equipo y deja claro quién podía abrirlos.',
    span: 2,
  },
  {
    icon: MessageSquare,
    title: 'Notas rápidas',
    description: 'Pasa instrucciones o detalles técnicos en un link limpio.',
    span: 1,
  },
  {
    icon: Key,
    title: 'Wallet access',
    description: 'Haz que solo la wallet correcta pueda abrir el share.',
    span: 1,
  },
  {
    icon: Image,
    title: 'Demo files',
    description: 'Ten tus archivos de demo listos para compartir en segundos.',
    span: 2,
  },
];

const features = [
  {
    icon: Link2,
    title: 'Links simples',
    description: 'Crea un share y mándalo como cualquier link.',
    span: 2,
  },
  {
    icon: Key,
    title: 'Acceso con wallet',
    description: 'Haz que solo una wallet específica pueda abrirlo.',
    span: 1,
  },
  {
    icon: FileText,
    title: 'Código, imágenes y archivos',
    description: 'Comparte snippets, assets, notas o archivos pequeños.',
    span: 1,
  },
  {
    icon: Shield,
    title: 'Sin cuenta tradicional',
    description: 'Conecta tu wallet y abre lo que te enviaron.',
    span: 2,
  },
  {
    icon: Users,
    title: 'Mis shares',
    description: 'Revisa lo que mandaste.',
    span: 1,
  },
  {
    icon: Inbox,
    title: 'Recibidos',
    description: 'Mira lo que llegó a tu wallet.',
    span: 1,
  },
  {
    icon: Fingerprint,
    title: 'Detalles del share',
    description: 'Consulta fecha, estado, hash y prueba en Solana cuando esté disponible.',
    span: 1,
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 80, damping: 18 },
  },
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

const FeatureCards = () => {
  return (
    <>
      {/* Use cases section */}
      <section className="relative border-t border-border/30">
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-[400px] w-[600px] -translate-x-1/2 translate-y-1/3 rounded-full bg-accent/[0.03] blur-[120px]" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ type: 'spring', stiffness: 80, damping: 18 }}
            className="mb-16"
          >
            <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-widest text-primary">
              Para builders Solana
            </span>
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Pensado para el flujo
              <br />
              de trabajo en Web3.
            </h2>
            <p className="mt-3 max-w-[52ch] text-base text-muted-foreground">
              Hackathons, equipos pequeños, comunidades. Donde la wallet ya es parte del flujo.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {useCases.map((item) => (
              <motion.div
                key={item.title}
                variants={cardVariants}
                className={`group flex flex-col gap-4 rounded-2xl border border-border/40 bg-card/30 p-6 transition-all duration-300 hover:border-border/70 hover:bg-card/60 ${
                  item.span === 2 ? 'md:col-span-2' : 'md:col-span-1'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground transition-colors duration-300 group-hover:bg-primary/10 group-hover:text-primary">
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Details callout */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ type: 'spring', stiffness: 80, damping: 18, delay: 0.15 }}
            className="mt-6 rounded-2xl border border-border/40 bg-card/20 px-8 py-6"
          >
            <h3 className="font-display text-lg font-semibold text-foreground">
              Detalles cuando hacen falta.
            </h3>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              Cada share puede mostrar sender, recipient, fecha, estado, huella del contenido y prueba en Solana cuando esté disponible.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Feature cards section */}
      <section className="relative border-t border-border/30">
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-[500px] w-[700px] -translate-x-1/2 translate-y-1/3 rounded-full bg-primary/[0.03] blur-[120px]" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ type: 'spring', stiffness: 80, damping: 18 }}
            className="mb-16"
          >
            <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-widest text-accent">
              Features
            </span>
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Simple por fuera,
              <br />
              sólido por dentro.
            </h2>
            <p className="mt-3 max-w-[52ch] text-base text-muted-foreground">
              Crea un share, elige quién lo abre y comparte el link. Sin cuentas, sin complicaciones.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={cardVariants}
                className={`group flex flex-col gap-4 rounded-2xl border border-border/40 bg-card/30 p-6 transition-all duration-300 hover:border-border/70 hover:bg-card/60 ${
                  feature.span === 2 ? 'md:col-span-2' : 'md:col-span-1'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground transition-colors duration-300 group-hover:bg-primary/10 group-hover:text-primary">
                  <feature.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </>
  );
};

export default FeatureCards;
