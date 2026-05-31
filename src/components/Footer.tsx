import { Shield } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-border/50 bg-background">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <span className="font-display text-sm font-medium text-muted-foreground">
            Te Lo Share
          </span>
        </div>

        <p className="text-xs text-muted-foreground/60">
          Built for Solana Vibe Bootcamp. On-chain proof, off-chain content.
        </p>

        <div className="flex items-center gap-4">
          <a
            href="https://solana.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground/60 transition-colors hover:text-primary"
          >
            Solana
          </a>
          <span className="text-border">·</span>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground/60 transition-colors hover:text-primary"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
