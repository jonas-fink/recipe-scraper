import { z } from 'zod';

/** Kanonische Kategorienliste (spiegelt FOOD_CATEGORIES im Client). */
// ponytail: duplicated list — extract to a shared package only if a third consumer appears
export const CATEGORIES = [
    'Breakfast',
    'Lunch',
    'Dinner',
    'Dessert',
    'Snack',
    'Drink',
    'Vegetarian',
    'Vegan',
] as const;

// z.url() allein akzeptiert javascript:/data:/file: → Protokoll erzwingen.
const httpUrl = z.url({ protocol: /^https?$/ }).max(2048);
const httpsUrl = z.url({ protocol: /^https$/ }).max(2048);

export const ingredientSchema = z.object({
    name: z.string().min(1).max(200),
    amount: z.number().nonnegative().nullable(),
    unit: z.string().max(50).nullable(),
    aisle: z.string().max(100).nullable().optional(),
});

export const recipeSchema = z.object({
    title: z.string().min(1).max(300),
    ingredients: z.array(ingredientSchema).max(200),
    instructions: z.array(z.string().min(1).max(5000)).max(200),
    // ponytail: lenient — tighten to z.enum(CATEGORIES) if the AI drifts off-list
    category: z.string().max(50).nullable(),
    cookTimeMinutes: z.number().nonnegative().nullable(),
    servings: z.number().nonnegative().nullable(),
});

const listName = z.string().trim().min(1).max(40);

/** Body für POST /api/recipes/extract */
export const extractSchema = z.object({
    url: httpUrl,
});

/** Body für POST /api/recipes (gespeichertes Rezept inkl. Quelle; ohne = selbst erstellt) */
export const saveRecipeSchema = recipeSchema.extend({
    sourceUrl: httpUrl.optional(),
    imageUrl: httpsUrl.optional(),
});

/** Body für PATCH /api/recipes/:id (Rezept-Metadaten + Inhalt aktualisieren) */
export const updateRecipeSchema = recipeSchema.partial().extend({
    imageUrl: httpsUrl.nullable().optional(),
    isPublished: z.boolean().optional(),
    isFavorite: z.boolean().optional(),
    lists: z.array(listName).max(20).optional(),
});

/** Body für PATCH /api/recipes/lists/:name (Liste umbenennen) */
export const renameListSchema = z.object({ name: listName });

const score = z.number().int().min(1).max(5);
// Teilbewertung erlaubt: jede Achse wird einzeln angetippt.
export const rateSchema = z
    .strictObject({ taste: score, difficulty: score, nutrition: score })
    .partial()
    .refine((o) => Object.keys(o).length > 0, 'Keine Bewertung angegeben');

export type Recipe = z.infer<typeof recipeSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
