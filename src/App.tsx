import { useMemo } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { E2EWalletAdapter } from './lib/e2eWalletAdapter';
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

const App = () => {
    const network = WalletAdapterNetwork.Devnet;
    const endpoint = useMemo(() => clusterApiUrl(network), [network]);

    const wallets = useMemo(() => [
        new PhantomWalletAdapter(),
        // E2EWalletAdapter is always registered but reports NotDetected (hidden
        // from the wallet modal) unless VITE_E2E_WALLET_SECRET is set, which
        // only happens when Playwright injects the test keypair.
        new E2EWalletAdapter(),
    ], []);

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
