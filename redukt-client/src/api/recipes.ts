import { api } from '../utils/api';

export { FOOD_CATEGORIES, categoryLabel } from '../utils/categories';

export interface Ingredient {
    name: string;
    amount: number | null;
    unit: string | null;
    aisle?: string | null; // nur Warenkorb: manuell gewählter Supermarkt-Bereich
}

export const RATING_AXES = [
    { key: 'taste', label: 'Geschmack' },
    { key: 'difficulty', label: 'Schwierigkeit' },
    { key: 'nutrition', label: 'Nährwert' },
] as const;
export type RatingAxis = (typeof RATING_AXES)[number]['key'];

// Community-Bewertung: Durchschnitte (1–5, null = noch keine) und eigene Wertung.
export type Rating = {
    count: number;
    mine?: Record<RatingAxis, number | null> | null;
} & Record<RatingAxis, number | null>;

export interface Recipe {
    _id?: string;
    title: string;
    ingredients: Ingredient[];
    instructions: string[];
    sourceUrl: string;
    status?: string;
    category?: string | null;
    cookTimeMinutes?: number | null;
    servings?: number | null;
    imageUrl?: string | null;
    isPublished?: boolean;
    isFavorite?: boolean;
    lists?: string[]; // eigene Listen (nur Bibliothek)
    userId?: { _id?: string; name?: string } | string;
    rating?: Rating; // nur Community-Endpunkte
}

export type RecipePatch = Partial<
    Pick<
        Recipe,
        | 'title'
        | 'ingredients'
        | 'instructions'
        | 'category'
        | 'cookTimeMinutes'
        | 'servings'
        | 'imageUrl'
        | 'isPublished'
        | 'isFavorite'
        | 'lists'
    >
>;

// Drop blank ingredient/step rows the user added but left empty — the backend
// Zod schema rejects empty ingredient names and empty instruction strings.
export const stripBlankRows = (recipe: Recipe): Recipe => ({
    ...recipe,
    ingredients: recipe.ingredients.filter((i) => i.name.trim() !== ''),
    instructions: recipe.instructions.filter((s) => s.trim() !== ''),
});

export const extractRecipe = (url: string) =>
    api.post<Recipe>('/recipes/extract', { url });

// Leere sourceUrl = selbst erstellt → Server vergibt eine manual://-ID.
export const saveRecipe = (recipe: Recipe) =>
    api.post<Recipe>('/recipes', {
        ...recipe,
        sourceUrl: recipe.sourceUrl || undefined,
    });

// Snapshot a community recipe into the current user's library as an independent copy.
export const addCommunityRecipeToLibrary = (r: Recipe) =>
    saveRecipe({
        title: r.title,
        ingredients: r.ingredients,
        instructions: r.instructions,
        category: r.category ?? null,
        cookTimeMinutes: r.cookTimeMinutes ?? null,
        servings: r.servings ?? null,
        sourceUrl: r.sourceUrl,
        ...(r.imageUrl ? { imageUrl: r.imageUrl } : {}),
    } as Recipe);

export const listRecipes = () => api.get<Recipe[]>('/recipes');

export const updateRecipe = (id: string, patch: RecipePatch) =>
    api.patch<Recipe>(`/recipes/${id}`, patch);

export const deleteRecipe = (id: string) => api.delete<void>(`/recipes/${id}`);

export const listCommunity = () => api.get<Recipe[]>('/recipes/community');

export const getRecipe = (id: string, signal?: AbortSignal) =>
    api.get<Recipe>(`/recipes/${id}`, signal);

export const getCommunityRecipe = (id: string, signal?: AbortSignal) =>
    api.get<Recipe>(`/recipes/community/${id}`, signal);

export const rateRecipe = (
    id: string,
    score: Partial<Record<RatingAxis, number>>,
) => api.put<Rating>(`/recipes/community/${id}/rating`, score);

export const uploadRecipeImage = (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.upload<Recipe>(`/recipes/${id}/image`, form);
};

export const renameList = (from: string, name: string) =>
    api.patch<{ name: string; count: number }>(
        `/recipes/lists/${encodeURIComponent(from)}`,
        { name },
    );

export const deleteList = (name: string) =>
    api.delete<void>(`/recipes/lists/${encodeURIComponent(name)}`);
