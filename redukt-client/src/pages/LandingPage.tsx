import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import Hero from '../components/Hero';
import Showcase from '../components/landing/Showcase';
import LoginCta from '../components/landing/LoginCta';
import { RecipePreview } from '../components/RecipePreview';
import {
    extractRecipe,
    saveRecipe,
    stripBlankRows,
    type Recipe,
} from '../api/recipes';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    // Share-Target (Android): Apps schicken den Link oft nur im Text mit.
    const urlParam =
        params.get('url') ||
        params.get('text')?.match(/https?:\/\/\S+/)?.[0] ||
        null;
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    // ?neu=1 (Bibliothek „+“): leerer Entwurf zum selbst Ausfüllen, ohne Link.
    const manual = params.has('neu');
    const [recipe, setRecipe] = useState<Recipe | null>(() =>
        manual
            ? {
                  title: '',
                  ingredients: [{ name: '', amount: null, unit: null }],
                  instructions: [''],
                  sourceUrl: '',
                  category: null,
                  cookTimeMinutes: null,
                  servings: null,
              }
            : null,
    );
    const [source, setSource] = useState(manual ? 'Eigenes Rezept' : '');
    const lastUrl = useRef(''); // StrictMode ruft Effekte doppelt auf → nicht zweimal extrahieren

    const handleExtract = async (url: string) => {
        setLoading(true);
        setError('');
        setRecipe(null);
        setSource(url);
        try {
            setRecipe(await extractRecipe(url));
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setLoading(false);
        }
    };

    // Link aus Topbar oder Teilen-Menü (?url=… / ?text=…) übernehmen, Parameter danach entfernen.
    useEffect(() => {
        if (!user || !urlParam || urlParam === lastUrl.current) return;
        lastUrl.current = urlParam;
        handleExtract(urlParam);
        setParams({}, { replace: true });
    }, [user, urlParam, setParams]);

    const handleSave = async () => {
        if (!recipe) return;
        if (!recipe.title.trim()) {
            toast.error('Bitte gib einen Titel ein');
            return;
        }
        setSaving(true);
        try {
            const saved = await saveRecipe(stripBlankRows(recipe));
            toast.success('Rezept gespeichert', { description: saved.title });
            navigate(saved._id ? `/library/${saved._id}` : '/library');
        } catch (e) {
            toast.error('Speichern fehlgeschlagen', {
                description: (e as Error).message,
            });
        } finally {
            setSaving(false);
        }
    };

    // Geteilter Link ohne Anmeldung: erst einloggen, danach hier weiter.
    if (!user && !authLoading && urlParam)
        return (
            <Navigate
                to="/login"
                state={{ from: `/?url=${encodeURIComponent(urlParam)}` }}
                replace
            />
        );

    // Eingeloggt ohne laufende Extraktion: Startseite ist die Bibliothek.
    if (user && !urlParam && !source) return <Navigate to="/library" replace />;

    return (
        <div
            className={`flex w-full flex-col items-center gap-8 px-4 py-8 ${user ? 'max-w-5xl' : 'max-w-6xl'}`}
        >
            {!user && (
                <Hero>
                    <LoginCta />
                </Hero>
            )}

            {user && (
                <div className="flex w-full max-w-3xl flex-col gap-1">
                    <h1 className="text-2xl font-bold">
                        {manual ? 'Neues Rezept' : <>Prüfen &amp; speichern</>}
                    </h1>
                    <p className="truncate font-mono text-xs text-text-muted">
                        {source}
                    </p>
                </div>
            )}

            {user && loading && (
                <p className="flex items-center gap-2 text-text-muted">
                    <LoaderCircle
                        size={20}
                        className="animate-spin text-primary"
                        aria-hidden
                    />
                    Rezept wird extrahiert…
                </p>
            )}
            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}

            {recipe && (
                // Ergebnis nach der Wartezeit sanft einblenden statt hart aufpoppen.
                <div className="enter-rise flex w-full justify-center">
                    <RecipePreview
                        recipe={recipe}
                        saving={saving}
                        onChange={setRecipe}
                        onSave={handleSave}
                    />
                </div>
            )}

            {!user && <Showcase />}
        </div>
    );
};

export default LandingPage;
