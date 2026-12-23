import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { NotebookPen, Star } from 'lucide-react';
import { toast } from 'sonner';
import {
    categoryLabel,
    deleteList,
    listRecipes,
    renameList,
    updateRecipe,
    type Recipe,
    type RecipePatch,
} from '../api/recipes';
import BrandGlyph from '../components/shared/BrandGlyph';
import CategoryTabs from '../components/shared/CategoryTabs';
import FilterBar from '../components/shared/FilterBar';
import { useUrlFilters } from '../utils/useUrlFilters';
import SearchBar from '../components/shared/SearchBar';
import { ListSkeleton } from '../components/Skeletons';
import { applyFilters } from '../utils/filter';

const FAV = '★'; // Tab-Wert für Favoriten; Listen-Tabs tragen ihren Namen mit Präfix
const LIST = 'l:';

const textButton =
    'cursor-pointer text-sm text-text-muted underline-offset-4 hover:text-text hover:underline';

const Library = () => {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilter] = useUrlFilters();
    const tab = filters.tab ?? '';
    const list = tab.startsWith(LIST) ? tab.slice(LIST.length) : '';
    // Zurück-Pfeil der Detailansicht kehrt mit denselben Filtern zurück.
    sessionStorage.setItem('libraryQuery', window.location.search);

    useEffect(() => {
        listRecipes()
            .then(setRecipes)
            .catch((e) => setError((e as Error).message))
            .finally(() => setLoading(false));
    }, []);

    const patch = async (id: string, patch: RecipePatch) => {
        try {
            const updated = await updateRecipe(id, patch);
            setRecipes((rs) => rs.map((r) => (r._id === id ? updated : r)));
        } catch (e) {
            toast.error('Änderung fehlgeschlagen', {
                description: (e as Error).message,
            });
        }
    };

    const lists = [...new Set(recipes.flatMap((r) => r.lists ?? []))].sort(
        (a, b) => a.localeCompare(b, 'de'),
    );

    // Listen lokal nachziehen statt neu laden: Umbenennen = ersetzen, Auflösen = entfernen.
    const relist = (from: string, to: string | null) =>
        setRecipes((rs) =>
            rs.map((r) =>
                r.lists?.includes(from)
                    ? {
                          ...r,
                          lists: [
                              ...new Set(
                                  r.lists.flatMap((l) =>
                                      l === from ? (to ? [to] : []) : [l],
                                  ),
                              ),
                          ],
                      }
                    : r,
            ),
        );

    const rename = async () => {
        const name = window.prompt('Neuer Name der Liste', list)?.trim();
        if (!name || name === list) return;
        try {
            await renameList(list, name);
            relist(list, name);
            setFilter('tab', LIST + name);
        } catch (e) {
            toast.error('Umbenennen fehlgeschlagen', {
                description: (e as Error).message,
            });
        }
    };

    const dissolve = async () => {
        if (!window.confirm(`Liste „${list}“ auflösen? Die Rezepte bleiben.`))
            return;
        try {
            await deleteList(list);
            relist(list, null);
            setFilter('tab', '');
        } catch (e) {
            toast.error('Auflösen fehlgeschlagen', {
                description: (e as Error).message,
            });
        }
    };

    const shown = applyFilters(
        recipes.filter(
            (r) =>
                (tab !== FAV || r.isFavorite) &&
                (!list || r.lists?.includes(list)),
        ),
        filters,
    );

    return (
        <div className="flex w-full max-w-5xl flex-col gap-4 px-5 py-6">
            <div className="flex items-center gap-2">
                <h1 className="min-w-0 flex-1 text-2xl font-bold tracking-tight md:text-3xl">
                    Bibliothek
                </h1>
                <Link
                    to="/?neu=1"
                    aria-label="Eigenes Rezept erstellen"
                    title="Eigenes Rezept erstellen"
                    className="flex size-11 items-center justify-center rounded-md border border-border bg-surface text-text hover:border-border-strong"
                >
                    <NotebookPen size={20} strokeWidth={1.5} aria-hidden />
                </Link>
            </div>

            <SearchBar
                query={filters.q ?? ''}
                onChange={(v) => setFilter('q', v)}
            />
            <FilterBar filters={filters} onChange={setFilter} />
            <CategoryTabs
                label="Liste"
                value={tab}
                onChange={(v) => setFilter('tab', v)}
                tabs={[
                    ['', 'Alle'],
                    [FAV, '★ Favoriten'],
                    ...lists.map((l) => [LIST + l, l] as const),
                ]}
            />
            {list && (
                <div className="flex gap-4">
                    <button type="button" onClick={rename} className={textButton}>
                        Umbenennen
                    </button>
                    <button type="button" onClick={dissolve} className={textButton}>
                        Liste auflösen
                    </button>
                </div>
            )}

            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}
            {!loading && shown.length === 0 && (
                <p className="text-text-muted">
                    {recipes.length === 0
                        ? 'Noch keine Rezepte — füge über den Rezept-Button einen Link ein oder schreib eins selbst (Stift oben).'
                        : 'Keine Treffer.'}
                </p>
            )}

            {loading ? (
                <ListSkeleton />
            ) : (
                <ul className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                    {shown.map((r) => (
                        <li
                            key={r._id}
                            className="flex items-center gap-3.5 border-b border-border py-2.5"
                        >
                            <Link
                                to={`/library/${r._id}`}
                                className="group flex min-w-0 flex-1 items-center gap-3.5 text-text"
                            >
                                {r.imageUrl ? (
                                    <img
                                        src={r.imageUrl}
                                        alt=""
                                        className="size-16 shrink-0 rounded-md object-cover"
                                    />
                                ) : (
                                    <span className="flex size-16 shrink-0 items-center justify-center rounded-md bg-elevated text-text-subtle/30">
                                        <BrandGlyph className="size-7" />
                                    </span>
                                )}
                                <span className="flex min-w-0 flex-col gap-1">
                                    <span className="truncate font-medium group-hover:text-primary">
                                        {r.title}
                                    </span>
                                    <span className="label-mono truncate">
                                        {[
                                            categoryLabel(r.category),
                                            r.cookTimeMinutes != null &&
                                                `${r.cookTimeMinutes} min`,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </span>
                                </span>
                            </Link>
                            <button
                                onClick={() =>
                                    patch(r._id!, { isFavorite: !r.isFavorite })
                                }
                                aria-pressed={!!r.isFavorite}
                                aria-label={`${r.title} als Favorit markieren`}
                                className={`flex size-11 shrink-0 cursor-pointer items-center justify-center ${
                                    r.isFavorite
                                        ? 'text-primary'
                                        : 'text-text-subtle hover:text-text'
                                }`}
                            >
                                <Star
                                    size={20}
                                    strokeWidth={1.5}
                                    fill={r.isFavorite ? 'currentColor' : 'none'}
                                    aria-hidden
                                />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default Library;
