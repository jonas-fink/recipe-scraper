import { useEffect, useRef, useState } from 'react';
import type { ApiError } from '../utils/api';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ChefHat, Sun, X } from 'lucide-react';
import { getRecipe, type Recipe } from '../api/recipes';
import { stepIngredients } from '../utils/cook';
import { CookSkeleton } from '../components/Skeletons';

const pad = (n: number) => String(n).padStart(2, '0');

const SWIPE_DISTANCE = 80; // px
const SWIPE_VELOCITY = 0.11; // px/ms über die ganze Geste — ein kurzer Wisch zählt auch
const EDGE_RESISTANCE = 0.2; // am ersten/letzten Schritt: Gummiband statt harter Wand

/**
 * Wischen zwischen Schritten (nur Touch/Stift). Während der Finger liegt, folgt der Inhalt
 * 1:1 per direktem style-Write (kein React-Render pro Move); losgelassen schnappt er per
 * CSS-Transition zurück oder es wird geblättert. Vertikal bleibt natives Scrollen (pan-y).
 */
const useSwipe = (
    canGo: (dir: 1 | -1) => boolean,
    go: (dir: 1 | -1) => void,
) => {
    const g = useRef<{
        id: number;
        x0: number;
        y0: number;
        t0: number;
        axis?: 'x' | 'y';
    } | null>(null);

    const offset = (dx: number) => {
        const dir = dx < 0 ? 1 : -1;
        return canGo(dir) ? dx : dx * EDGE_RESISTANCE;
    };
    // Bewegt wird der aktuelle Schritt (erstes Kind der Karte), nicht die Karte selbst.
    const stepOf = (e: React.PointerEvent) =>
        e.currentTarget.firstElementChild as HTMLElement | null;
    const reset = (el: HTMLElement) => {
        el.style.transition = '';
        el.style.translate = '';
        el.style.opacity = '';
    };

    return {
        onPointerDown: (e: React.PointerEvent) => {
            if (e.pointerType === 'mouse') return;
            g.current = {
                id: e.pointerId,
                x0: e.clientX,
                y0: e.clientY,
                t0: e.timeStamp,
            };
        },
        onPointerMove: (e: React.PointerEvent) => {
            const s = g.current;
            const el = stepOf(e);
            if (!s || !el || e.pointerId !== s.id) return;
            const dx = e.clientX - s.x0;
            const dy = e.clientY - s.y0;
            if (!s.axis) {
                if (Math.hypot(dx, dy) < 8) return; // Achse erst nach etwas Bewegung festlegen
                s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                if (s.axis === 'y') return;
                try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                    /* Pointer schon weg (z. B. synthetische Events) — Wischen geht auch ohne Capture */
                }
                el.style.transition = 'none'; // Finger = Element, keine Nachzieh-Transition
            }
            if (s.axis !== 'x') return;
            const x = offset(dx);
            el.style.translate = `${x}px 0`;
            el.style.opacity = String(Math.max(0.3, 1 - Math.abs(x) / 250));
        },
        onPointerUp: (e: React.PointerEvent) => {
            const s = g.current;
            g.current = null;
            const el = stepOf(e);
            if (!s || !el || s.axis !== 'x') return;
            const dx = e.clientX - s.x0;
            const dir = dx < 0 ? 1 : -1;
            const fast =
                Math.abs(dx) / (e.timeStamp - s.t0) > SWIPE_VELOCITY &&
                Math.abs(dx) > 24;
            reset(el);
            if (canGo(dir) && (Math.abs(dx) > SWIPE_DISTANCE || fast)) go(dir);
        },
        onPointerCancel: (e: React.PointerEvent) => {
            g.current = null;
            const el = stepOf(e);
            if (el) reset(el);
        },
    };
};

// Vollbild-Kochmodus: ein Schritt pro Ansicht, Bildschirm bleibt an.
const CookMode = () => {
    const { id } = useParams();
    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [i, setI] = useState(0);
    const [dir, setDir] = useState<1 | -1>(1); // Blätterrichtung → Einflugseite des neuen Schritts
    const [done, setDone] = useState(false);
    const count = recipe?.instructions.length ?? 0;

    const canGo = (d: 1 | -1) => i + d >= 0 && i + d < count;
    const go = (d: 1 | -1) => {
        if (!canGo(d)) return;
        setDir(d);
        setI(i + d);
    };
    const swipe = useSwipe(canGo, go);

    // Pfeiltasten am Laptop auf der Arbeitsplatte.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (done) return;
            if (e.key === 'ArrowRight')
                setI((n) => (setDir(1), Math.min(n + 1, count - 1)));
            if (e.key === 'ArrowLeft')
                setI((n) => (setDir(-1), Math.max(n - 1, 0)));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [count, done]);
    const [awake, setAwake] = useState(false);

    useEffect(() => {
        const ctrl = new AbortController();
        getRecipe(id!, ctrl.signal)
            .then(setRecipe)
            .catch((e) => {
                if (ctrl.signal.aborted) return;
                setRecipe(null); // 404 → „nicht gefunden“-Ansicht
                if ((e as ApiError).status !== 404)
                    setError((e as Error).message);
            })
            .finally(() => !ctrl.signal.aborted && setLoading(false));
        return () => ctrl.abort();
    }, [id]);

    // Screen Wake Lock: nicht überall verfügbar (z. B. ältere Safari) → still weglassen.
    useEffect(() => {
        let lock: WakeLockSentinel | null = null;
        let cancelled = false;
        const request = async () => {
            try {
                const l = await navigator.wakeLock?.request('screen');
                if (cancelled) {
                    l?.release();
                    return;
                }
                lock = l ?? null;
                setAwake(!!lock);
            } catch {
                setAwake(false);
            }
        };
        request();
        // Der Lock fällt beim Tab-Wechsel weg → beim Zurückkommen neu anfordern.
        const onVisible = () => {
            if (document.visibilityState === 'visible') request();
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisible);
            lock?.release().catch(() => {});
        };
    }, []);

    const back = `/library/${id}`;
    if (loading) return <CookSkeleton />;
    if (!recipe || recipe.instructions.length === 0)
        return (
            <div className="flex flex-col gap-2 p-8 text-text-muted">
                <p>{error || 'Dieses Rezept hat keine Schritte.'}</p>
                <Link to={back} className="text-primary underline">
                    ← Zurück zum Rezept
                </Link>
            </div>
        );

    const steps = recipe.instructions;
    const last = i === steps.length - 1;
    const uses = stepIngredients(steps[i], recipe.ingredients);

    return (
        <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-4 px-4 pt-4 pb-7">
            <div className="flex items-center gap-3">
                <Link
                    to={back}
                    aria-label="Kochmodus verlassen"
                    className="flex size-11 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text hover:border-border-strong"
                >
                    <X size={20} strokeWidth={1.5} aria-hidden />
                </Link>
                <span className="min-w-0 flex-1 truncate font-medium">
                    {recipe.title}
                </span>
                <span className="font-mono text-sm text-text-muted">
                    {pad(i + 1)} / {pad(steps.length)}
                </span>
            </div>

            <div
                className="grid gap-1"
                style={{
                    gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
                }}
                aria-hidden
            >
                {steps.map((_, k) => (
                    <span
                        key={k}
                        className="h-1 overflow-hidden rounded-full bg-border"
                    >
                        {/* Füllung wächst von links; rückwärts schrumpft sie wieder. */}
                        <span
                            className="block h-full origin-left bg-primary transition-[scale] duration-250 ease-(--ease-out)"
                            style={{ scale: k <= i || done ? '1 1' : '0 1' }}
                        />
                    </span>
                ))}
            </div>

            {/* Eigene keys: sonst verwendet React die Section wieder und @starting-style greift nie. */}
            {done ? (
                <section
                    key="done"
                    className="cook-done flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-6 text-center"
                >
                    <svg
                        viewBox="0 0 52 52"
                        className="size-20 text-primary"
                        aria-hidden
                    >
                        <circle
                            cx="26"
                            cy="26"
                            r="24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            opacity="0.25"
                        />
                        <path
                            className="cook-check"
                            pathLength={1}
                            d="M15 27l7 7 15-16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <h2 className="text-3xl font-bold tracking-tight">
                        Guten Appetit!
                    </h2>
                    <p className="text-text-muted">
                        {recipe.title} ist fertig.
                    </p>
                </section>
            ) : (
                <section
                    key="steps"
                    aria-live="polite"
                    {...swipe}
                    className="flex flex-1 touch-pan-y flex-col overflow-hidden rounded-xl border border-border bg-surface select-none"
                >
                    {/* key={i}: jeder Schritt mountet neu → @starting-style fliegt ihn aus Blätterrichtung ein. */}
                    <div
                        key={i}
                        className="step-enter flex flex-1 flex-col gap-5 p-6"
                        style={{ '--dir': dir } as React.CSSProperties}
                    >
                        <span className="label-mono">Schritt</span>
                        <span className="text-8xl leading-[0.8] font-bold tracking-tighter text-primary">
                            {pad(i + 1)}
                        </span>
                        <p className="text-2xl leading-snug font-medium">
                            {steps[i]}
                        </p>
                        <span className="flex-1" />
                        {uses.length > 0 && (
                            <div className="flex flex-col gap-2 border-t border-border pt-3.5">
                                <span className="label-mono">
                                    Für diesen Schritt
                                </span>
                                {uses.map((u, k) => (
                                    <div key={k} className="flex gap-3">
                                        <span className="w-20 shrink-0 font-mono text-sm text-primary">
                                            {[u.amount, u.unit]
                                                .filter(
                                                    (x) =>
                                                        x != null && x !== '',
                                                )
                                                .join(' ')}
                                        </span>
                                        <span>{u.name}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            )}

            {awake && (
                <span className="label-mono flex items-center gap-1.5 text-primary!">
                    <Sun size={14} strokeWidth={1.5} aria-hidden />
                    Bildschirm bleibt an
                </span>
            )}

            <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <button
                    onClick={() => (done ? setDone(false) : go(-1))}
                    disabled={i === 0 && !done}
                    className="flex h-15 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface font-medium text-text disabled:opacity-40"
                >
                    <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
                    Zurück
                </button>
                {done ? (
                    <Link
                        to={back}
                        className="flex h-15 items-center justify-center gap-2 rounded-lg bg-primary text-lg font-bold text-bg hover:bg-primary-soft"
                    >
                        <ChefHat size={20} aria-hidden />
                        Zum Rezept
                    </Link>
                ) : last ? (
                    <button
                        onClick={() => setDone(true)}
                        className="flex h-15 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-lg font-bold text-bg hover:bg-primary-soft"
                    >
                        Fertig
                    </button>
                ) : (
                    <button
                        onClick={() => go(1)}
                        className="flex h-15 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-lg font-bold text-bg hover:bg-primary-soft"
                    >
                        Weiter
                        <ArrowRight size={20} aria-hidden />
                    </button>
                )}
            </div>
        </div>
    );
};

export default CookMode;
