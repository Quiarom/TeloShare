import { Link, useLocation } from 'react-router-dom';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { TerminalSquare, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { revokeWalletSession } from '../lib/walletAuth';

const Header = () => {
  const { connected, publicKey } = useWallet();
  const lastWalletAddress = useRef<string | null>(null);

  useEffect(() => {
    if (connected && publicKey) {
      lastWalletAddress.current = publicKey.toBase58();
      return;
    }
    if (!connected && lastWalletAddress.current) {
      void revokeWalletSession(lastWalletAddress.current);
      lastWalletAddress.current = null;
    }
  }, [connected, publicKey]);
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Inicio' },
    { to: '/create', label: 'Crear' },
    { to: '/docs', label: 'Docs' },
    ...(connected ? [{ to: '/dashboard', label: 'Mis shares' }] : []),
    ...(connected ? [{ to: '/inbox', label: 'Recibidos' }] : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between px-6 lg:px-10">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity duration-200 hover:opacity-80">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <TerminalSquare className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-foreground">
            Te Lo <span className="text-primary">Share</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                isActive(link.to)
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <WalletMultiButton />
          <button
            type="button"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-[background-color,color] duration-200 hover:bg-secondary hover:text-foreground md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in border-t border-border/60 bg-background/95 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1 px-4 py-3" aria-label="Navegación móvil">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-200 ${
                  isActive(link.to)
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
