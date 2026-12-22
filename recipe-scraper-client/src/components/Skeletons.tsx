// Lade-Platzhalter in der Form der echten Seiten → kein Layout-Sprung, wenn die Daten kommen.
// Ein `animate-pulse` pro Skelett (am Wrapper), nicht pro Balken.

const Bar = ({ className = '' }: { className?: string }) => (
    <div className={`rounded-sm bg-elevated ${className}`} />
);

const busy = {
    role: 'status',
    'aria-busy': true,
    'aria-label': 'Lädt…',
} as const;

const Row = () => (
    <div className="flex items-center gap-3.5 py-2.5">
        <Bar className="size-16 shrink-0 rounded-md" />
        <div className="flex flex-1 flex-col gap-2">
            <Bar className="h-4 w-2/3" />
            <Bar className="h-3 w-1/3" />
        </div>
    </div>
);

export const ListSkeleton = ({ count = 6 }: { count?: number }) => (
    <div className="flex w-full animate-pulse flex-col" {...busy}>
        {Array.from({ length: count }, (_, i) => (
            <Row key={i} />
        ))}
    </div>
);

const NAME_WIDTHS = ['w-1/2', 'w-2/3', 'w-2/5', 'w-3/5', 'w-1/3', 'w-1/2'];

// Titel, Meta-Zeile, Zutaten- und Schritt-Spalte (wie RecipeView)
export const RecipeBodySkeleton = () => (
    <div className="flex w-full animate-pulse flex-col gap-5" {...busy}>
        <div className="flex flex-col gap-2.5">
            <Bar className="h-8 w-2/3" />
            <Bar className="h-3 w-40" />
        </div>
        <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col">
                {NAME_WIDTHS.map((w, i) => (
                    <div
                        key={i}
                        className="flex gap-3 border-b border-border py-3.5"
                    >
                        <Bar className="h-4 w-16 shrink-0" />
                        <Bar className={`h-4 ${w}`} />
                    </div>
                ))}
            </div>
            <div className="flex flex-col gap-5 max-md:hidden">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-3.5">
                        <Bar className="h-4 w-5 shrink-0" />
                        <div className="flex flex-1 flex-col gap-2">
                            <Bar className="h-4 w-full" />
                            <Bar className={`h-4 ${NAME_WIDTHS[i]}`} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

// Detailseite: Button-Leiste, Bild, Rezept. `actions` = Anzahl Buttons rechts.
export const RecipeSkeleton = ({ actions = 3 }: { actions?: number }) => (
    <div className="flex w-full max-w-5xl flex-col gap-5 px-5 py-5">
        <div className="flex animate-pulse items-center gap-2" aria-hidden>
            <Bar className="size-11 rounded-md" />
            <span className="flex-1" />
            {Array.from({ length: actions }, (_, i) => (
                <Bar key={i} className="size-11 rounded-md" />
            ))}
        </div>
        <Bar className="h-44 w-full animate-pulse rounded-lg" />
        <RecipeBodySkeleton />
    </div>
);

// Einkaufsliste: echte Überschrift, Zeilen wie SortableItem
export const CartSkeleton = () => (
    <div className="flex w-full max-w-2xl flex-col gap-4 px-5 py-6">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Einkaufsliste
        </h1>
        <div className="flex animate-pulse flex-col gap-4" {...busy}>
            <Bar className="h-11 w-full rounded-md" />
            <div className="flex flex-col">
                {NAME_WIDTHS.map((w, i) => (
                    <div
                        key={i}
                        className="flex min-h-12 items-center gap-2.5 border-b border-border"
                    >
                        <Bar className="size-5 shrink-0" />
                        <Bar className="h-4 w-14 shrink-0" />
                        <span className="w-4 shrink-0" />
                        <Bar className={`h-4 ${w}`} />
                    </div>
                ))}
            </div>
        </div>
    </div>
);

// Kochmodus: Kopfzeile, Fortschritt, Schritt-Karte
export const CookSkeleton = () => (
    <div
        className="mx-auto flex min-h-dvh w-full max-w-2xl animate-pulse flex-col gap-4 px-4 pt-4 pb-7"
        {...busy}
    >
        <div className="flex items-center gap-3">
            <Bar className="size-11 shrink-0 rounded-md" />
            <Bar className="h-5 flex-1" />
            <Bar className="h-4 w-14" />
        </div>
        <Bar className="h-1 w-full rounded-full" />
        <div className="flex flex-1 flex-col gap-5 rounded-xl border border-border bg-surface p-6">
            <Bar className="h-3 w-16" />
            <Bar className="h-20 w-32 rounded-md" />
            <div className="flex flex-col gap-3">
                <Bar className="h-7 w-full" />
                <Bar className="h-7 w-3/4" />
            </div>
        </div>
    </div>
);
