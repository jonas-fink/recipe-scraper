import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Toaster } from 'sonner';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { AuthProvider } from './context/AuthContext.tsx';
import './index.css';
import App from './App.tsx';
import { syncFavicon } from './utils/favicon.ts';

syncFavicon();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
                {/* Einziger Toaster der App — Styling über Theme-Variablen statt richColors (ein Akzent: Lime). */}
                <Toaster
                    theme="dark"
                    position="bottom-center"
                    offset={{ bottom: 'var(--toast-bottom)' }}
                    mobileOffset={{ bottom: 'var(--toast-bottom)' }}
                    icons={{
                        success: <CircleCheck size={18} className="text-primary" />,
                        error: <CircleAlert size={18} className="text-danger" />,
                        info: <Info size={18} className="text-text-muted" />,
                    }}
                    style={
                        {
                            '--normal-bg': 'var(--color-elevated)',
                            '--normal-border': 'var(--color-border-strong)',
                            '--normal-text': 'var(--color-text)',
                            '--border-radius': 'var(--radius-md)',
                            fontFamily: 'var(--font-sans)',
                        } as React.CSSProperties
                    }
                />
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>,
);
