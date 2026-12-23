// Ohne App-Importe, damit filter.check.ts in Node läuft.
export const FOOD_CATEGORIES = [
    'Breakfast',
    'Lunch',
    'Dinner',
    'Dessert',
    'Snack',
    'Drink',
    'Vegetarian',
    'Vegan',
] as const;

// Deutsche Anzeige-Labels für die kanonischen API-/DB-Kategorien (siehe BRAND.md).
const CATEGORY_LABELS: Record<string, string> = {
    Breakfast: 'Frühstück',
    Lunch: 'Mittag',
    Dinner: 'Abendessen',
    Dessert: 'Dessert',
    Snack: 'Snack',
    Drink: 'Getränk',
    Vegetarian: 'Vegetarisch',
    Vegan: 'Vegan',
};

export const categoryLabel = (category?: string | null): string =>
    category ? (CATEGORY_LABELS[category] ?? category) : '';
