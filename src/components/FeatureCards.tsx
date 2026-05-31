import { Link2, Key, Fingerprint, Shield, FileText, Users } from 'lucide-react';
import { motion } from 'framer-motion';

// Asymmetric bento: each row has col-span-2 + col-span-1 (alternating)
// Rule: NO 3-equal-column rows
const features = [
  {
    icon: Link2,
    title: 'Links simples',
    description:
      'Crea un share y mándalo como cualquier link.',
    span: 2,
    detail: null,
  },
  {
    icon: Key,
    title: 'Acceso con wallet',
    description:
      'Haz que solo una wallet específica pueda abrirlo.',
    span: 1,
    detail: null,
  },
  {
    icon: FileText,
    title: 'Texto, imágenes y archivos',
    description:
      'Comparte notas, código, imágenes o archivos pequeños.',
    span: 1,
    detail: null,
  },
  {
    icon: Fingerprint,
    title: 'Detalles del share',
    description:
      'Consulta fecha, estado, hash y prueba en Solana cuando esté disponible.',
    span: 2,
    detail: null,
  },
  {
    icon: Shield,
    title: 'Sin cuenta tradicional',
    description:
      'Conecta tu wallet y abre lo que te enviaron.',
    span: 1,
    detail: null,
  },
  {
    icon: Users,
    title: 'Mis shares',
    description:
      'Revisa lo que mandaste.',
    span: 2,
    detail: null,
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
    <section className="relative border-t border-border/30">
      {/* Subtle background bloom */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-[500px] w-[700px] -translate-x-1/2 translate-y-1/3 rounded-full bg-primary/[0.03] blur-[120px]" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">

        {/* Section header */}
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

        {/* Bento grid — asymmetric col-span alternation */}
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
              {/* Icon */}
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground transition-colors duration-300 group-hover:bg-primary/10 group-hover:text-primary">
                <feature.icon className="h-5 w-5" />
              </div>

              {/* Text */}
              <div className="flex-1">
                <h3 className="font-display text-base font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>

              {/* Detail line — only on span-2 cards */}
              {feature.detail && (
                <p className="border-t border-border/30 pt-4 text-xs text-muted-foreground/50">
                  {feature.detail}
                </p>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default FeatureCards;
