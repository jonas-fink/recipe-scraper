import { z } from 'zod';

// Deutsche Standardmeldungen für alle Schemas (z. B. „Ungültig: URL“).
z.config(z.locales.de());

// Feldnamen sind englische Bezeichner → für Fehlermeldungen eindeutschen.
const LABELS: Record<string, string> = {
    url: 'Link',
    sourceUrl: 'Quell-Link',
    imageUrl: 'Bild-Link',
    email: 'E-Mail',
    password: 'Passwort',
    currentPassword: 'Aktuelles Passwort',
    newPassword: 'Neues Passwort',
    name: 'Name',
    role: 'Rolle',
    title: 'Titel',
    ingredients: 'Zutaten',
    instructions: 'Schritte',
    amount: 'Menge',
    unit: 'Einheit',
    aisle: 'Bereich',
    category: 'Kategorie',
    cookTimeMinutes: 'Zubereitungszeit',
    servings: 'Portionen',
    date: 'Datum',
    from: 'Von',
    to: 'Bis',
    recipeId: 'Rezept',
};

/** Validierungsfehler als „Feld: Meldung; …“ (z.prettifyError hängt englisches „→ at“ an). */
export const formatZodError = (error: z.ZodError): string =>
    error.issues
        .map((i) => {
            const path = i.path
                .map((p) =>
                    typeof p === 'number'
                        ? p + 1
                        : (LABELS[String(p)] ?? String(p)),
                )
                .join(' › ');
            return path ? `${path}: ${i.message}` : i.message;
        })
        .join('; ');
