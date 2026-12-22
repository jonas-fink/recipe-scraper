import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import {
    ArrowRight,
    BookOpen,
    CalendarDays,
    ChefHat,
    Check,
    Minus,
    Plus,
    Share2,
    ShoppingBasket,
    Star,
    Sun,
    Users,
} from 'lucide-react';
import BrandGlyph from '../shared/BrandGlyph';

// Logged-out-Startseite unterhalb des Heros: „So funktioniert's“, Feature-Bento, Abschluss-CTA.
// Alle Mockups sind reines HTML/CSS im App-Look; Animationen in index.css (landing-*).

const Step = ({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) => (
    <li className="reveal flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex h-40 flex-col justify-center overflow-hidden rounded-lg border border-border bg-bg p-4">
            {children}
        </div>
        <div className="flex flex-col gap-1">
            <span className="font-mono text-xs text-primary">0{n}</span>
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="text-sm text-text-muted">{text}</p>
        </div>
    </li>
);

const Feature = ({
    Icon,
    title,
    text,
    className = '',
    children,
}: {
    Icon: typeof BookOpen;
    title: string;
    text: string;
    className?: string;
    children: ReactNode;
}) => (
    <li className={`reveal flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-surface p-5 ${className}`}>
        <div className="flex flex-col gap-1">
            <h3 className="flex items-center gap-2 text-lg font-bold">
                <Icon size={18} className="text-primary" aria-hidden /> {title}
            </h3>
            <p className="text-sm text-text-muted">{text}</p>
        </div>
        <div aria-hidden className="mt-auto">
            {children}
        </div>
    </li>
);

const caption = [
    'Nonnas Pasta 🍅 Ihr braucht nur ',
    ['200 g Spaghetti'],
    ', ',
    ['400 g Tomaten'],
    ', ',
    ['2 Knoblauchzehen'],
    ' und frisches ',
    ['Basilikum'],
    '. Sauce 20 Min köcheln…',
];

const library = [
    { t: 'Pasta al Pomodoro', meta: 'Abendessen · 25 min', fav: true },
    { t: 'Overnight Oats', meta: 'Frühstück · 10 min' },
    { t: 'Shakshuka', meta: 'Mittag · 20 min', fav: true },
    { t: 'Zitronen-Tarte', meta: 'Dessert · 45 min' },
];

const week = [
    ['Mo', 'Pasta al Pomodoro', 2],
    ['Di', null],
    ['Mi', 'Shakshuka', 4],
    ['Do', 'Ramen', 2],
] as const;

const cart = [
    ['Obst & Gemüse', [['600 g', 'Tomaten'], ['1 Bund', 'Basilikum'], ['4', 'Knoblauchzehen']]],
    ['Vorrat', [['200 g', 'Spaghetti'], ['3 EL', 'Olivenöl']]],
] as const;

const cookSteps = [
    'Knoblauch in Olivenöl goldgelb anschwitzen.',
    'Tomaten dazugeben, 20 Min köcheln lassen.',
    'Spaghetti al dente kochen und unterheben.',
];

const Showcase = () => (
    <div className="flex w-full flex-col gap-24 pb-8">
        {/* So funktioniert's */}
        <section aria-labelledby="how" className="flex flex-col gap-8">
            <div className="reveal flex flex-col gap-2">
                <span className="label-mono text-primary!">So funktioniert's</span>
                <h2 id="how" className="text-3xl font-bold tracking-tight md:text-4xl">
                    Vom Reel zum Rezept in Sekunden.
                </h2>
            </div>
            <ol className="grid gap-4 md:grid-cols-3">
                <Step n={1} title="Link einfügen" text="Reel, TikTok, Facebook-Video oder Rezeptseite – einfach den Link reinkopieren oder direkt aus der App teilen.">
                    <div className="flex h-11 items-center gap-2 rounded-md border border-primary bg-surface px-3 font-mono text-xs">
                        <span className="landing-type">instagram.com/reel/C9x…</span>
                    </div>
                    <div className="mt-3 flex h-9 w-32 items-center justify-center gap-1.5 self-end rounded-md bg-primary text-xs font-bold text-bg">
                        Rezept holen <ArrowRight size={14} />
                    </div>
                </Step>
                <Step n={2} title="KI liest mit" text="Caption, Untertitel und Beschreibung werden ausgewertet. Mengen, Zutaten und Schritte landen sauber strukturiert.">
                    <p className="text-sm leading-relaxed text-text-muted">
                        {caption.map((part, i) =>
                            typeof part === 'string' ? (
                                part
                            ) : (
                                <mark key={i} className="landing-mark" style={{ '--i': i } as CSSProperties}>
                                    {part[0]}
                                </mark>
                            ),
                        )}
                    </p>
                </Step>
                <Step n={3} title="Prüfen & speichern" text="Du siehst das Ergebnis, passt an, was du willst, und speicherst es in deiner Bibliothek.">
                    <span className="label-mono">Zutaten</span>
                    <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                        {[['200 g', 'Spaghetti'], ['400 g', 'Tomaten'], ['2', 'Knoblauchzehen'], ['1 Bund', 'Basilikum']].map(([amt, name], i) => (
                            <li key={name} className="landing-row flex gap-3" style={{ '--i': i } as CSSProperties}>
                                <span className="w-14 font-mono text-primary">{amt}</span>
                                {name}
                            </li>
                        ))}
                    </ul>
                </Step>
            </ol>
        </section>

        {/* Features */}
        <section aria-labelledby="features" className="flex flex-col gap-8">
            <div className="reveal flex flex-col gap-2">
                <span className="label-mono text-primary!">Alles an einem Ort</span>
                <h2 id="features" className="text-3xl font-bold tracking-tight md:text-4xl">
                    Speichern, planen, einkaufen, kochen.
                </h2>
            </div>
            <ul className="grid gap-4 md:grid-cols-6">
                <Feature Icon={BookOpen} title="Deine Bibliothek" text="Alle Rezepte mit Bild, Kategorie und Favoriten – durchsuchbar statt in 40 gespeicherten Reels verstreut." className="md:col-span-3">
                    <ul className="flex flex-col">
                        {library.map((r) => (
                            <li key={r.t} className="flex items-center gap-3 border-b border-border py-2 last:border-0">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-elevated text-text-subtle/30">
                                    <BrandGlyph className="size-5" />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="truncate text-sm font-medium">{r.t}</span>
                                    <span className="label-mono truncate">{r.meta}</span>
                                </span>
                                <Star
                                    size={15}
                                    strokeWidth={1.5}
                                    className={`shrink-0 ${r.fav ? 'fill-primary text-primary' : 'text-text-subtle'}`}
                                />
                            </li>
                        ))}
                    </ul>
                </Feature>

                <Feature Icon={CalendarDays} title="Wochenplan" text="Rezepte auf Tage ziehen, Portionen anpassen – und mit einem Klick alles auf die Einkaufsliste." className="md:col-span-3">
                    <ul className="flex flex-col">
                        {week.map(([d, r, p]) => (
                            <li key={d} className="flex items-center gap-3 border-b border-border py-1.5 last:border-0">
                                <span className="w-7 font-mono text-xs text-text-muted uppercase">{d}</span>
                                {r ? (
                                    <span className="flex h-9 flex-1 items-center gap-2 rounded-md border border-border bg-elevated pr-1 pl-2.5 text-sm">
                                        <span className="flex-1 truncate">{r}</span>
                                        <span className="flex items-center rounded-sm border border-border-strong text-text-muted">
                                            <Minus size={12} className="mx-1" />
                                            <span className="w-4 text-center font-mono text-xs text-text">{p}</span>
                                            <Plus size={12} className="mx-1" />
                                        </span>
                                    </span>
                                ) : (
                                    <span className="landing-drop flex h-9 flex-1 items-center rounded-md border border-dashed border-border-strong px-2.5 text-sm text-text-muted">
                                        <span className="landing-drop-item truncate">Overnight Oats</span>
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </Feature>

                <Feature Icon={ShoppingBasket} title="Smarte Einkaufsliste" text="Gleiche Zutaten werden zusammengerechnet und nach Supermarkt-Bereichen sortiert." className="md:col-span-2">
                    <div className="landing-cart flex flex-col gap-3">
                        {cart.map(([aisle, items], a) => (
                            <div key={aisle}>
                                <span className="label-mono">{aisle}</span>
                                <ul className="mt-1 flex flex-col gap-1 text-sm">
                                    {items.map(([amt, name], i) => (
                                        <li
                                            key={name}
                                            className="landing-check flex items-center gap-2"
                                            style={{ '--i': a * 3 + i } as CSSProperties}
                                        >
                                            <span className="landing-box flex size-4 items-center justify-center rounded-xs border border-border-strong">
                                                <Check size={11} strokeWidth={3} />
                                            </span>
                                            <span className="w-12 font-mono text-xs text-text-muted">{amt}</span>
                                            <span className="landing-name">{name}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </Feature>

                <Feature Icon={ChefHat} title="Kochmodus" text="Ein Schritt pro Ansicht, große Schrift, wischen zum Blättern – und der Bildschirm bleibt an." className="md:col-span-2">
                    <div className="flex h-44 flex-col gap-2 rounded-lg border border-border bg-bg p-4">
                        <div className="flex items-center justify-between">
                            <span className="label-mono">Schritt</span>
                            <span className="flex items-center gap-1 font-mono text-[10px] text-primary">
                                <Sun size={11} /> BILDSCHIRM AN
                            </span>
                        </div>
                        <div className="relative flex-1">
                            {cookSteps.map((s, i) => (
                                <p
                                    key={s}
                                    className="landing-cook absolute inset-0 text-lg leading-snug font-bold"
                                    style={{ '--i': i } as CSSProperties}
                                >
                                    <span className="mb-1 block font-mono text-xs font-normal text-text-muted">
                                        {i + 1} / {cookSteps.length}
                                    </span>
                                    {s}
                                </p>
                            ))}
                        </div>
                    </div>
                </Feature>

                <Feature Icon={Users} title="Community" text="Entdecke, was andere kochen, und übernimm Rezepte als eigene Kopie in deine Bibliothek." className="md:col-span-2">
                    <div className="flex flex-col gap-2">
                        {[['Thai Green Curry', 'Abendessen · von Lea'], ['Kürbis-Risotto', 'Vegetarisch · von Jan']].map(([t, meta], i) => (
                            <div key={t} className="flex items-center gap-3 rounded-md border border-border bg-elevated p-2">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-bg text-text-subtle/30">
                                    <BrandGlyph className="size-5" />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="truncate text-sm font-bold">{t}</span>
                                    <span className="label-mono truncate">{meta}</span>
                                </span>
                                <span
                                    className={`flex h-7 shrink-0 items-center gap-1 rounded-sm px-2 text-xs font-bold ${
                                        i === 0 ? 'bg-primary text-bg' : 'border border-border-strong text-text-muted'
                                    }`}
                                >
                                    {i === 0 ? <Plus size={12} /> : <Check size={12} />}
                                    {i === 0 ? 'Merken' : 'Gemerkt'}
                                </span>
                            </div>
                        ))}
                    </div>
                </Feature>

                <Feature
                    Icon={Share2}
                    title="Direkt aus Instagram & Co. teilen"
                    text="Redukt als App installieren und Reels über das Teilen-Menü schicken – kein Kopieren nötig."
                    className="md:col-span-6"
                >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-text-muted">
                        {['Reel ansehen', 'Teilen', 'Redukt', 'Rezept fertig'].map((s, i, all) => (
                            <span key={s} className="flex items-center gap-2">
                                <span
                                    className={`rounded-sm border px-2.5 py-1.5 ${
                                        i === all.length - 1 ? 'border-primary text-primary' : 'border-border-strong'
                                    }`}
                                >
                                    {s}
                                </span>
                                {i < all.length - 1 && <ArrowRight size={14} />}
                            </span>
                        ))}
                    </div>
                </Feature>
            </ul>
        </section>

        {/* Abschluss */}
        <section className="reveal flex flex-col items-center gap-5 rounded-xl border border-border bg-surface px-6 py-12 text-center">
            <h2 className="max-w-xl text-3xl font-bold tracking-tight md:text-4xl">
                Schluss mit Screenshots von Rezepten.
            </h2>
            <p className="max-w-md text-text-muted">Kostenlos registrieren und deine erste Sammlung anlegen.</p>
            <div className="flex flex-wrap justify-center gap-2">
                <Link
                    to="/signup"
                    className="flex h-12 items-center gap-2 rounded-md bg-primary px-6 font-bold text-bg hover:bg-primary-soft"
                >
                    Konto erstellen <ArrowRight size={18} aria-hidden />
                </Link>
                <Link
                    to="/community"
                    className="flex h-12 items-center rounded-md border border-border-strong px-6 font-medium hover:bg-elevated"
                >
                    Community ansehen
                </Link>
            </div>
        </section>
    </div>
);

export default Showcase;
