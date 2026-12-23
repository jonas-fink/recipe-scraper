import type { Recipe } from '../api/recipes';
import { categoryLabel } from './categories.ts';

// Filter + Sortierung für Bibliothek und Community, rein clientseitig
// (beide Listen kommen komplett vom Server).
// Werte als Strings, weil sie direkt aus den URL-Parametern kommen.
export type Filters = Partial<
    Record<'q' | 'category' | 'time' | 'rating' | 'sort', string>
>;

type Item = Pick<Recipe, 'title' | 'category' | 'cookTimeMinutes' | 'rating'>;

// [Wert, Label, nur mit Community-Bewertung]
export const SORTS = [
    ['', 'Neueste', false],
    ['az', 'A–Z', false],
    ['time', 'Kürzeste Kochzeit', false],
    ['taste', 'Bester Geschmack', true],
    ['easy', 'Am einfachsten', true],
    ['healthy', 'Am gesündesten', true],
] as const;
export const TIMES = ['15', '30', '60'] as const;
export const MIN_RATINGS = ['3', '4'] as const;

const neg = (v: number | null | undefined) => (v == null ? null : -v);
// Aufsteigend sortieren; null (unbekannt) immer ans Ende.
const KEYS: Record<string, (r: Item) => number | null | undefined> = {
    time: (r) => r.cookTimeMinutes,
    taste: (r) => neg(r.rating?.taste),
    easy: (r) => r.rating?.difficulty,
    healthy: (r) => neg(r.rating?.nutrition),
};

export const applyFilters = <T extends Item>(recipes: T[], f: Filters): T[] => {
    const q = f.q?.trim().toLowerCase() ?? '';
    const maxTime = Number(f.time) || Infinity;
    const minRating = Number(f.rating) || 0;
    const out = recipes.filter(
        (r) =>
            (!f.category || r.category === f.category) &&
            (r.cookTimeMinutes ?? Infinity) <= maxTime &&
            (r.rating?.taste ?? 0) >= minRating &&
            (!q ||
                [r.title, r.category ?? '', categoryLabel(r.category)].some((s) =>
                    s.toLowerCase().includes(q),
                )),
    );
    if (f.sort === 'az')
        return out.sort((a, b) => a.title.localeCompare(b.title, 'de'));
    const key = KEYS[f.sort ?? ''];
    if (!key) return out; // Neueste: Serverreihenfolge
    const val = (r: T) => key(r) ?? Infinity;
    return out.sort((a, b) => val(a) - val(b) || 0); // Infinity - Infinity = NaN → gleich
};
