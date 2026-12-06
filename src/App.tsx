import { useEffect, useMemo, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork, type WalletAdapter } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';
import NotFound from './pages/NotFound';
import Index from './pages/Index';
import CreateDrop from './pages/CreateDrop';
import ViewDrop from './pages/ViewDrop';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Receipt from './pages/Receipt';
import Docs from './pages/Docs';

import '@solana/wallet-adapter-react-ui/styles.css';

function isE2ERuntime(): boolean {
  if (import.meta.env.VITE_E2E === 'true') return true;
  return Boolean(
    typeof window !== 'undefined' &&
      (window as unknown as Record<string, unknown>).__E2E_WALLET_SECRET__
  );
}

const App = () => {
    const network = WalletAdapterNetwork.Devnet;
    const endpoint = useMemo(() => clusterApiUrl(network), [network]);
    const e2eRuntime = useMemo(() => isE2ERuntime(), []);
    const [e2eAdapter, setE2EAdapter] = useState<WalletAdapter | null>(null);

    useEffect(() => {
        if (!e2eRuntime) return;
        let cancelled = false;
        import('./lib/e2eWalletAdapter').then(({ E2EWalletAdapter }) => {
            if (!cancelled) setE2EAdapter(new E2EWalletAdapter() as unknown as WalletAdapter);
        });
        return () => { cancelled = true; };
    }, [e2eRuntime]);

    const wallets = useMemo(() => {
        const adapters: WalletAdapter[] = [new PhantomWalletAdapter()];
        if (e2eAdapter) adapters.push(e2eAdapter);
        return adapters;
    }, [e2eAdapter]);

    if (e2eRuntime && !e2eAdapter) return null;

    return (
        <ConnectionProvider endpoint={endpoint}>
            <WalletProvider wallets={wallets} autoConnect>
                <WalletModalProvider>
                    <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/create" element={<CreateDrop />} />
                        <Route path="/drop/:dropId" element={<ViewDrop />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/inbox" element={<Inbox />} />
                        <Route path="/receipt/:dropId" element={<Receipt />} />
                        <Route path="/docs" element={<Docs />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                    <Toaster />
                </WalletModalProvider>
            </WalletProvider>
        </ConnectionProvider>
    );
};

export default App;
