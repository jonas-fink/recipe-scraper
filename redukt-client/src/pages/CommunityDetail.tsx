import { useEffect, useState } from 'react';
import type { ApiError } from '../utils/api';
import { Link, useNavigate, useParams } from 'react-router';
import {
    getCommunityRecipe,
    listRecipes,
    addCommunityRecipeToLibrary,
    rateRecipe,
    RATING_AXES,
    type RatingAxis,
    type Recipe,
} from '../api/recipes';
import { ArrowLeft, Check, Globe, Plus, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import RecipeView from '../components/RecipeView';
import BrandGlyph from '../components/shared/BrandGlyph';
import { RecipeSkeleton } from '../components/Skeletons';

const authorName = (userId: Recipe['userId']): string =>
    typeof userId === 'object' && userId?.name ? userId.name : 'Unbekannt';

const CommunityDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [alreadyInLibrary, setAlreadyInLibrary] = useState(false);

    useEffect(() => {
        const ctrl = new AbortController();
        getCommunityRecipe(id!, ctrl.signal)
            .then(setRecipe)
            .catch((e) => {
                if (ctrl.signal.aborted) return;
                setRecipe(null); // 404 → „nicht gefunden“-Ansicht
                if ((e as ApiError).status !== 404)
                    setError((e as Error).message);
            })
            .finally(() => !ctrl.signal.aborted && setLoading(false));
        return () => ctrl.abort();
    }, [id]);

    // Flag if the logged-in user already has this recipe (by source) in their library.
    useEffect(() => {
        if (!recipe?.sourceUrl) return;
        listRecipes()
            .then((rs) =>
                setAlreadyInLibrary(
                    rs.some((r) => r.sourceUrl === recipe.sourceUrl),
                ),
            )
            .catch(() => {});
    }, [recipe?.sourceUrl]);

    const add = async () => {
        if (!recipe) return;
        setSaving(true);
        try {
            const copy = await addCommunityRecipeToLibrary(recipe);
            setSaved(true);
            toast.success('In deiner Bibliothek gespeichert', {
                description: recipe.title,
                action: {
                    label: 'Öffnen',
                    onClick: () =>
                        navigate(
                            copy._id ? `/library/${copy._id}` : '/library',
                        ),
                },
            });
        } catch (e) {
            toast.error('Speichern fehlgeschlagen', {
                description: (e as Error).message,
            });
        } finally {
            setSaving(false);
        }
    };

    // Optimistisch: Stern sofort setzen, Server-Durchschnitte übernehmen, bei Fehler zurück.
    const rate = async (key: RatingAxis, value: number) => {
        if (!recipe?._id || !recipe.rating) return;
        const prev = recipe.rating;
        const mine = prev.mine ?? {
            taste: null,
            difficulty: null,
            nutrition: null,
        };
        setRecipe(
            (r) =>
                r && {
                    ...r,
                    rating: { ...prev, mine: { ...mine, [key]: value } },
                },
        );
        try {
            const rating = await rateRecipe(recipe._id, { [key]: value });
            setRecipe((r) => r && { ...r, rating });
        } catch (e) {
            setRecipe((r) => r && { ...r, rating: prev });
            toast.error('Bewertung fehlgeschlagen', {
                description: (e as Error).message,
            });
        }
    };

    if (loading) return <RecipeSkeleton actions={1} />;
    if (!recipe)
        return (
            <div className="flex flex-col gap-2 p-8 text-text-muted">
                <p>Rezept nicht gefunden.</p>
                <Link to="/community" className="text-primary underline">
                    ← Zurück zur Community
                </Link>
            </div>
        );

    const done = saved || alreadyInLibrary;
    const own =
        typeof recipe.userId === 'object' && recipe.userId._id === user?.id;
    const iconButton =
        'flex size-11 items-center justify-center rounded-md border border-border bg-surface text-text hover:border-border-strong';

    return (
        <div className="flex w-full max-w-5xl flex-col gap-5 px-5 py-5">
            <div className="flex items-center justify-between gap-2">
                <Link
                    to="/community"
                    aria-label="Zurück zur Community"
                    className={iconButton}
                >
                    <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
                </Link>
                {/^https?:\/\//i.test(recipe.sourceUrl ?? '') && (
                    <a
                        href={recipe.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-11 items-center gap-1.5 rounded-md border border-border bg-surface px-3 font-mono text-xs text-text hover:border-border-strong"
                    >
                        <Globe size={16} strokeWidth={1.5} aria-hidden />
                        Original
                    </a>
                )}
            </div>

            {recipe.imageUrl ? (
                <img
                    src={recipe.imageUrl}
                    alt=""
                    className="max-h-80 w-full rounded-lg object-cover"
                />
            ) : (
                <div className="flex h-40 w-full items-center justify-center rounded-lg bg-elevated text-text-subtle/25">
                    <BrandGlyph className="size-12" />
                </div>
            )}

            <RecipeView
                recipe={recipe}
                byline={`von ${authorName(recipe.userId)}`}
            />

            {recipe.rating && (
                <section
                    aria-labelledby="rating-heading"
                    className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 md:max-w-xl"
                >
                    <div className="flex items-baseline justify-between gap-2">
                        <h2 id="rating-heading" className="font-bold">
                            Bewertung
                        </h2>
                        <span className="label-mono">
                            {recipe.rating.count === 1
                                ? '1 Bewertung'
                                : `${recipe.rating.count} Bewertungen`}
                        </span>
                    </div>
                    <p className="text-xs text-text-muted">
                        {own
                            ? 'Dein Rezept – bewerten können es die anderen.'
                            : 'Mehr Sterne = leckerer, aufwendiger, nahrhafter.'}
                    </p>
                    {RATING_AXES.map(({ key, label }) => {
                        const avg = recipe.rating![key];
                        const mine = recipe.rating!.mine?.[key] ?? 0;
                        return (
                            <div
                                key={key}
                                className="flex flex-wrap items-center gap-x-3"
                            >
                                <span className="w-28 text-sm">{label}</span>
                                <span className="label-mono ml-auto md:order-last">
                                    {avg == null ? '–' : `Ø ${avg.toFixed(1)}`}
                                </span>
                                {!own && (
                                    <div
                                        role="group"
                                        aria-label={label}
                                        className="flex basis-full md:basis-auto"
                                    >
                                        {[1, 2, 3, 4, 5].map((n) => (
                                            <button
                                                key={n}
                                                onClick={() => rate(key, n)}
                                                aria-label={`${label}: ${n} von 5`}
                                                aria-pressed={mine === n}
                                                className={`flex size-11 cursor-pointer items-center justify-center ${
                                                    n <= mine
                                                        ? 'text-primary'
                                                        : 'text-text-subtle hover:text-text-muted'
                                                }`}
                                            >
                                                <Star
                                                    size={22}
                                                    strokeWidth={1.5}
                                                    fill={
                                                        n <= mine
                                                            ? 'currentColor'
                                                            : 'none'
                                                    }
                                                    aria-hidden
                                                />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </section>
            )}

            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}

            <button
                onClick={add}
                disabled={saving || done}
                className="flex h-13 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary font-bold text-bg hover:bg-primary-soft disabled:cursor-default disabled:bg-elevated disabled:text-text-muted md:self-start md:px-8"
            >
                {done ? (
                    <Check size={20} aria-hidden />
                ) : (
                    <Plus size={20} aria-hidden />
                )}
                {saved
                    ? 'In deiner Bibliothek gespeichert'
                    : alreadyInLibrary
                      ? 'Schon in deiner Bibliothek'
                      : saving
                        ? 'Speichere…'
                        : 'In meine Bibliothek'}
            </button>
        </div>
    );
};

export default CommunityDetail;
