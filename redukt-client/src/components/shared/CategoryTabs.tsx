import { useLayoutEffect, useRef } from 'react';
import { categoryLabel, FOOD_CATEGORIES } from '../../api/recipes';

type CategoryTabsProps = {
    value: string; // '' = alle
    onChange: (category: string) => void;
    // [Wert, Label]; Standard: „Alle + FOOD_CATEGORIES“ (Community). Bibliothek: eigene Listen.
    tabs?: (readonly [string, string])[];
    label?: string;
};

const CATEGORY_TABS = ['', ...FOOD_CATEGORIES].map(
    (c) => [c, c ? categoryLabel(c) : 'Alle'] as const,
);

// Unterstrich-Tabs für Bibliothek und Community.
// Ein einziger Unterstrich gleitet zum aktiven Tab (translate + scale, kein Layout).
const CategoryTabs = ({
    value,
    onChange,
    tabs = CATEGORY_TABS,
    label = 'Kategorie',
}: CategoryTabsProps) => {
    const list = useRef<HTMLDivElement>(null);
    const bar = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const place = () => {
            const tab = list.current?.querySelector<HTMLElement>(
                '[aria-selected="true"]',
            );
            const b = bar.current;
            if (!tab || !b) return;
            // 1px breiter Balken, per scale auf Tabbreite gezogen.
            b.style.translate = `${tab.offsetLeft}px 0`;
            b.style.scale = `${tab.offsetWidth} 1`;
            // Erst nach der ersten Platzierung animieren, sonst gleitet er beim Laden von links rein.
            requestAnimationFrame(() =>
                b.classList.add('transition-[translate,scale]'),
            );
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [value, tabs.length]);

    return (
        <div
            ref={list}
            role="tablist"
            aria-label={label}
            className="relative flex w-full gap-5 overflow-x-auto border-b border-border"
        >
            {tabs.map(([c, text]) => (
                <button
                    key={c}
                    role="tab"
                    aria-selected={value === c}
                    onClick={() => onChange(c)}
                    className={`h-10 shrink-0 cursor-pointer ${
                        value === c
                            ? 'font-medium text-text'
                            : 'text-text-muted hover:text-text'
                    }`}
                >
                    {text}
                </button>
            ))}
            <span
                ref={bar}
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left bg-primary duration-200 ease-(--ease-in-out) motion-reduce:transition-none"
            />
        </div>
    );
};

export default CategoryTabs;
