import { lazy, Suspense } from 'react';
import { Routes, Route, Link } from 'react-router';
import AppLayout from './layout/AppLayout';
import LandingPage from './pages/LandingPage';
import ProtectedRoute from './components/ProtectedRoute';

// Routen außer der Startseite lazy laden → kleinerer Initial-Chunk.
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const Library = lazy(() => import('./pages/Library'));
const RecipeDetail = lazy(() => import('./pages/RecipeDetail'));
const Community = lazy(() => import('./pages/Community'));
const CommunityDetail = lazy(() => import('./pages/CommunityDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Planner = lazy(() => import('./pages/Planner'));
const CookMode = lazy(() => import('./pages/CookMode'));
const Settings = lazy(() => import('./pages/Settings'));
const Impressum = lazy(() =>
    import('./pages/Legal').then((m) => ({ default: m.Impressum })),
);
const Datenschutz = lazy(() =>
    import('./pages/Legal').then((m) => ({ default: m.Datenschutz })),
);
const Kontakt = lazy(() =>
    import('./pages/Legal').then((m) => ({ default: m.Kontakt })),
);

const NotFound = () => (
    <div className="flex flex-col gap-2 p-8 text-text-muted">
        <p>Seite nicht gefunden.</p>
        <Link to="/" className="text-primary underline">
            ← Zur Startseite
        </Link>
    </div>
);

const App = () => {
    return (
        <Suspense fallback={null}>
            <Routes>
                <Route path="/" element={<AppLayout />}>
                    <Route index element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/impressum" element={<Impressum />} />
                    <Route path="/datenschutz" element={<Datenschutz />} />
                    <Route path="/kontakt" element={<Kontakt />} />
                    <Route element={<ProtectedRoute />}>
                        <Route path="/community" element={<Community />} />
                        <Route
                            path="/community/:id"
                            element={<CommunityDetail />}
                        />
                        <Route path="/library" element={<Library />} />
                        <Route path="/library/:id" element={<RecipeDetail />} />
                        <Route path="/cart" element={<Cart />} />
                        <Route path="/planner" element={<Planner />} />
                        <Route path="/einstellungen" element={<Settings />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                </Route>
                {/* Kochmodus: Vollbild, ohne Dock und Footer */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/library/:id/cook" element={<CookMode />} />
                </Route>
            </Routes>
        </Suspense>
    );
};

export default App;
