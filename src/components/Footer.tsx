import { TerminalSquare } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-[1480px] flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row lg:px-10">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
            <TerminalSquare className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-foreground">Te Lo Share</span>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Comparte por link. Abre con wallet. Proof cuando suma, no cuando estorba.
        </p>

        <div className="flex items-center gap-4">
          <a
            href="https://solana.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
          >
            Solana
          </a>
          <span className="text-border">·</span>
          <a
            href="https://github.com/Quiarom/TeloShare"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
