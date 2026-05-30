import { Upload, Hash, Link2, Eye } from 'lucide-react';

const steps = [
  {
    icon: Upload,
    number: '01',
    title: 'Paste or Upload',
    description:
      'Drop in text, an image, or any file up to 50 MB. Content is stored off-chain in encrypted Supabase Storage.',
    accent: 'primary' as const,
  },
  {
    icon: Hash,
    number: '02',
    title: 'Hash & Sign',
    description:
      'A SHA-256 hash of your content is computed in-browser. Your wallet signs a transaction recording the hash on Solana.',
    accent: 'accent' as const,
  },
  {
    icon: Link2,
    number: '03',
    title: 'Share the Link',
    description:
      'Get a unique URL. Recipients can view by public link, wallet address, or a magic email link — no wallet required.',
    accent: 'primary' as const,
  },
  {
    icon: Eye,
    number: '04',
    title: 'Verify Anytime',
    description:
      'Anyone can re-hash the content and verify it matches the on-chain proof. Immutable, timestamped, forever.',
    accent: 'accent' as const,
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="relative border-t border-border/30">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-16 text-center">
          <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-widest text-primary">
            How it works
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Four steps to verifiable proof
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground">
            Your content never touches the blockchain. Only a cryptographic
            fingerprint is recorded — permanently.
          </p>
        </div>

        {/* Steps grid */}
        <div className="stagger-children grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div
              key={step.number}
              className="group relative rounded-2xl border border-border/50 bg-card/40 p-6 transition-all duration-300 hover:border-border hover:bg-card/80"
            >
              {/* Step number */}
              <span className="font-mono text-xs text-muted-foreground/40">
                {step.number}
              </span>

              {/* Icon */}
              <div
                className={`mt-4 flex h-11 w-11 items-center justify-center rounded-xl ${
                  step.accent === 'primary'
                    ? 'bg-primary/10 text-primary'
                    : 'bg-accent/10 text-accent'
                } transition-colors duration-300 group-hover:${
                  step.accent === 'primary' ? 'bg-primary/15' : 'bg-accent/15'
                }`}
              >
                <step.icon className="h-5 w-5" />
              </div>

              {/* Text */}
              <h3 className="mt-4 font-display text-base font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
