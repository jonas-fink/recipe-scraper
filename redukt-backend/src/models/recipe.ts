import { Schema, model } from 'mongoose';

export const ingredientSchema = new Schema(
    {
        name: { type: String, required: true },
        amount: { type: Number, default: null },
        unit: { type: String, default: null },
        aisle: { type: String, default: null }, // Supermarkt-Bereich (nur Warenkorb)
    },
    { _id: false },
);

const score = { type: Number, min: 1, max: 5 }; // Achsen einzeln bewertbar
// Community-Bewertung, eine pro Nutzer. Nicht standardmäßig mitgeladen: nur die
// Community-Endpunkte holen sie (+ratings) und geben daraus Durchschnitte aus.
const ratingSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        taste: score,
        difficulty: score,
        nutrition: score,
    },
    { _id: false },
);

const recipeSchema = new Schema(
    {
        title: { type: String, required: true },
        ingredients: [ingredientSchema],
        instructions: [String],
        sourceUrl: { type: String, required: true },
        status: { type: String, enum: ['draft', 'saved'], default: 'saved' },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        imageUrl: { type: String, default: null },
        category: { type: String, default: null },
        cookTimeMinutes: { type: Number, default: null },
        servings: { type: Number, default: null },
        isPublished: { type: Boolean, default: false, index: true },
        isFavorite: { type: Boolean, default: false },
        // Eigene Listen (privat; Rezepte sind Kopien pro Nutzer). Listen = alle hier benutzten Namen.
        lists: { type: [String], default: [] },
        // ponytail: eingebettet statt eigener Collection; auslagern, falls Rezepte Tausende Bewertungen bekommen.
        ratings: { type: [ratingSchema], default: [], select: false },
    },
    { timestamps: true },
);

// Race-feste Duplikatprüfung (create/publish): die Checks im Controller liefern nur
// die schöneren Fehlermeldungen, die Indizes garantieren es (11000 → 409).
recipeSchema.index({ userId: 1, sourceUrl: 1 }, { unique: true });
recipeSchema.index(
    { sourceUrl: 1 },
    { unique: true, partialFilterExpression: { isPublished: true } },
);

export default model('Recipe', recipeSchema);
