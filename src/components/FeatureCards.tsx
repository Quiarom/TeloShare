import { Shield, Globe, Key, Clock, Fingerprint, Wallet } from 'lucide-react';

const features = [
  {
    icon: Shield,
    title: 'Zero-Knowledge Content',
    description:
      'Content never touches the blockchain. Only a SHA-256 hash is recorded — no one can reconstruct your data from the proof.',
  },
  {
    icon: Globe,
    title: 'No Wallet? No Problem',
    description:
      'Recipients access drops via public link or magic email. Wallet optional for receivers — zero friction.',
  },
  {
    icon: Key,
    title: 'Wallet-Gated Drops',
    description:
      'Restrict access to specific wallet addresses. The content only decrypts for authorized recipients.',
  },
  {
    icon: Clock,
    title: 'Immutable Timestamps',
    description:
      'Solana slot timestamps provide a tamper-proof record of when the content was created and shared.',
  },
  {
    icon: Fingerprint,
    title: 'Verifiable Integrity',
    description:
      'Anyone can re-hash the content and compare it to the on-chain proof. If it matches, the content is authentic.',
  },
  {
    icon: Wallet,
    title: 'Sender Attribution',
    description:
      'Every proof includes the sender\'s public key. Cryptographic attribution you can verify independently.',
  },
];

const FeatureCards = () => {
  return (
    <section className="relative border-t border-border/30">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-[500px] w-[600px] -translate-x-1/2 translate-y-1/3 rounded-full bg-primary/[0.03] blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-16 text-center">
          <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-widest text-accent">
            Features
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Built for trust, designed for humans
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground">
            ProofDrop combines the simplicity of Pastebin with the permanence of
            a blockchain — without the complexity.
          </p>
        </div>

        {/* Features grid */}
        <div className="stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-border/40 bg-card/30 p-6 transition-all duration-300 hover:border-border/80 hover:bg-card/60"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                <feature.icon className="h-5 w-5" />
              </div>

              <h3 className="mt-4 font-display text-base font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeatureCards;
