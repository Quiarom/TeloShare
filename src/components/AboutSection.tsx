import { motion, type Variants } from 'framer-motion';

const fields = [
  {
    label: 'Nombre del proyecto',
    value: 'Te Lo Share',
    span: 'lg:col-span-1',
  },
  {
    label: '¿Qué estamos construyendo?',
    value:
      'Texto, código, imágenes y archivos convertidos en un link limpio. Público cuando alcanza, bloqueado por wallet cuando importa quién entra. Sin cuentas, sin fricción.',
    span: 'lg:col-span-2',
  },
  {
    label: '¿Para quién es?',
    value:
      'Builders en Solana: equipos de hackathon, freelancers, comunidades y devs que comparten snippets, assets y entregas sin crear cuentas ni levantar infraestructura.',
    span: 'lg:col-span-1',
  },
  {
    label: '¿Qué problema resuelve?',
    value:
      'Mandás cosas por WhatsApp, Telegram, Discord o DM. Después nadie sabe cuál era el link bueno. Te Lo Share ordena ese flujo: un share, un link, control claro de quién puede abrirlo.',
    span: 'lg:col-span-2',
  },
  {
    label: '¿Cuál es la acción principal?',
    value: 'Crear un share: elegir qué compartir, decidir si es público o wallet-gated, copiar el link y mandarlo.',
    span: 'lg:col-span-1',
  },
  {
    label: '¿Cuál es la versión mínima?',
    value:
      'Crear share · elegir acceso público o por wallet · abrir share con verificación de wallet · recibo con huella SHA-256.',
    span: 'lg:col-span-1',
  },
  {
    label: 'Estado actual',
    value: 'MVP en desarrollo — hackathon Colosseum 2025.',
    span: 'lg:col-span-1',
  },
  {
    label: 'Próximos pasos',
    value:
      'Prueba on-chain en Solana, expiración de links, gate por email, soporte para más tipos de archivo y tamaños mayores.',
    span: 'lg:col-span-2',
  },
  {
    label: 'Equipo / roles',
    value: '— Por completar —',
    span: 'lg:col-span-1',
    placeholder: true,
  },
];

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055 } },
};

const cardVariant: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } },
};

const AboutSection = () => (
  <section id="sobre-el-proyecto" className="relative border-t border-border bg-background">
    <div className="mx-auto max-w-[1480px] px-6 py-24 lg:px-10 lg:py-32">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="mb-16"
      >
        <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">Documentación</p>
        <h2 className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
          Sobre el proyecto.
        </h2>
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        className="grid gap-4 lg:grid-cols-3"
      >
        {fields.map((field) => (
          <motion.div
            key={field.label}
            variants={cardVariant}
            className={`surface-card rounded-2xl p-6 ${field.span}`}
          >
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {field.label}
            </p>
            <p
              className={`text-base font-medium leading-relaxed ${
                field.placeholder ? 'italic text-muted-foreground/50' : 'text-foreground'
              }`}
            >
              {field.value}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default AboutSection;
