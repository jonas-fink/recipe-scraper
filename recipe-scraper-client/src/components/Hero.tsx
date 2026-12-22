import { lazy, Suspense, type ReactNode } from 'react';

// three.js nur für die Logged-out-Startseite → eigener Chunk, blockiert den ersten Paint nicht.
const HeroScene = lazy(() => import('./landing/HeroScene'));

const Hero = ({ children }: { children: ReactNode }) => {
    return (
        <section className="grid w-full items-center gap-6 pt-4 md:grid-cols-[1.1fr_1fr] md:pt-10">
            <div className="flex min-w-0 flex-col gap-5 max-md:order-2">
                <span className="font-mono text-xs tracking-widest text-primary">
                    LINK → REZEPT → KOCHEN
                </span>
                <h1 className="text-4xl leading-[1.05] font-bold tracking-tight md:text-6xl">
                    Verwandle jedes Reel in ein Rezept, das du{' '}
                    <span className="text-primary">wirklich kochen</span> kannst.
                </h1>
                <p className="max-w-xl text-text-muted md:text-lg">
                    Füge einen Link von Insta, Facebook, TikTok oder z.B.
                    Chefkoch ein. Wir extrahieren die Zutaten und Kochschritte
                    und machen daraus ein Rezept, das du planen, einkaufen und
                    kochen kannst.
                </p>
                {children}
            </div>
            {/* Feste Höhe reservieren → kein Layout-Sprung, wenn die Szene nachlädt */}
            <div className="h-64 w-full md:h-[34rem]">
                <Suspense fallback={null}>
                    <HeroScene />
                </Suspense>
            </div>
        </section>
    );
};

export default Hero;
