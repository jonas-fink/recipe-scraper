import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { categoryLabel, listCommunity, type Recipe } from '../api/recipes';
import BrandGlyph from '../components/shared/BrandGlyph';
import SearchBar from '../components/shared/SearchBar';
import CategoryTabs from '../components/shared/CategoryTabs';
import FilterBar from '../components/shared/FilterBar';
import { useUrlFilters } from '../utils/useUrlFilters';
import { applyFilters } from '../utils/filter';
import { ListSkeleton } from '../components/Skeletons';

const authorName = (userId: Recipe['userId']): string =>
    typeof userId === 'object' && userId?.name ? userId.name : 'Unbekannt';

const Community = () => {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilter] = useUrlFilters();

    useEffect(() => {
        listCommunity()
            .then(setRecipes)
            .catch((e) => setError((e as Error).message))
            .finally(() => setLoading(false));
    }, []);

    const shown = applyFilters(recipes, filters);

    return (
        <div className="flex w-full max-w-6xl flex-col gap-4 px-5 py-6">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                Community
            </h1>
            <SearchBar
                query={filters.q ?? ''}
                onChange={(v) => setFilter('q', v)}
            />
            <FilterBar filters={filters} onChange={setFilter} community />
            <CategoryTabs
                value={filters.category ?? ''}
                onChange={(v) => setFilter('category', v)}
            />

            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}
            {!loading && shown.length === 0 && (
                <p className="text-text-muted">
                    {recipes.length === 0
                        ? 'Noch keine veröffentlichten Rezepte.'
                        : 'Keine Treffer.'}
                </p>
            )}

            {loading ? (
                <ListSkeleton />
            ) : (
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-4">
                    {shown.map((r) => (
                        <Link
                            key={r._id}
                            to={`/community/${r._id}`}
                            className="group flex min-w-0 flex-col gap-2 text-text"
                        >
                            {r.imageUrl ? (
                                <img
                                    src={r.imageUrl}
                                    alt=""
                                    className="aspect-4/3 w-full rounded-lg object-cover transition-[filter] duration-200 group-hover:brightness-110"
                                />
                            ) : (
                                <div className="flex aspect-4/3 w-full items-center justify-center rounded-lg bg-elevated text-text-subtle/25">
                                    <BrandGlyph className="size-10" />
                                </div>
                            )}
                            <span className="font-medium hyphens-auto group-hover:text-primary">
                                {r.title}
                            </span>
                            <span className="label-mono truncate">
                                {[
                                    categoryLabel(r.category),
                                    `von ${authorName(r.userId)}`,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </span>
                            {(r.cookTimeMinutes != null ||
                                r.rating?.taste != null) && (
                                <span className="label-mono -mt-1 truncate">
                                    {[
                                        r.rating?.taste != null &&
                                            `★ ${r.rating.taste.toFixed(1)} (${r.rating.count})`,
                                        r.cookTimeMinutes != null &&
                                            `${r.cookTimeMinutes} min`,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </span>
                            )}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Community;
