// Tagesdeckel für /extract über alle Nutzer (EXTRACT_DAILY_LIMIT, Standard 50).
// ponytail: im Speicher, eine Instanz — ein Neustart setzt den Zähler zurück.
let day = '';
let used = 0;

/** Verbraucht eine Extraktion; false, wenn das Tageslimit (UTC) erreicht ist. */
export const takeExtraction = (): boolean => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) {
        day = today;
        used = 0;
    }
    if (used >= Number(process.env.EXTRACT_DAILY_LIMIT ?? 50)) return false;
    used++;
    return true;
};
