import { categoryLabel, FOOD_CATEGORIES } from '../../api/recipes';
import { MIN_RATINGS, SORTS, TIMES, type Filters } from '../../utils/filter';

const select =
    'h-9 min-w-0 cursor-pointer rounded-md border border-border bg-surface px-2 text-sm text-text outline-none hover:border-border-strong focus:border-primary';

type FilterBarProps = {
    filters: Filters;
    onChange: (key: keyof Filters, value: string) => void;
    community?: boolean; // Bewertungsfilter/-sortierung; Kategorie dort als Tabs
};

const FilterBar = ({ filters, onChange, community }: FilterBarProps) => (
    <div className="grid grid-cols-3 gap-2 md:flex">
        <select
            aria-label="Sortierung"
            value={filters.sort ?? ''}
            onChange={(e) => onChange('sort', e.target.value)}
            className={select}
        >
            {SORTS.filter(([, , rated]) => community || !rated).map(([v, l]) => (
                <option key={v} value={v}>
                    {l}
                </option>
            ))}
        </select>
        {!community && (
            <select
                aria-label="Kategorie"
                value={filters.category ?? ''}
                onChange={(e) => onChange('category', e.target.value)}
                className={select}
            >
                <option value="">Kategorie</option>
                {FOOD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                        {categoryLabel(c)}
                    </option>
                ))}
            </select>
        )}
        <select
            aria-label="Kochzeit"
            value={filters.time ?? ''}
            onChange={(e) => onChange('time', e.target.value)}
            className={select}
        >
            <option value="">Kochzeit</option>
            {TIMES.map((t) => (
                <option key={t} value={t}>
                    bis {t} min
                </option>
            ))}
        </select>
        {community && (
            <select
                aria-label="Mindestbewertung Geschmack"
                value={filters.rating ?? ''}
                onChange={(e) => onChange('rating', e.target.value)}
                className={select}
            >
                <option value="">Bewertung</option>
                {MIN_RATINGS.map((r) => (
                    <option key={r} value={r}>
                        ab {r} ★ Geschmack
                    </option>
                ))}
            </select>
        )}
    </div>
);

export default FilterBar;
