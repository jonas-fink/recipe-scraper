import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, NavLink, useNavigate } from 'react-router';
import {
    ArrowRight,
    BookOpen,
    CalendarDays,
    Link as LinkIcon,
    LogOut,
    Plus,
    ShoppingBasket,
    Users,
    X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const TABS = [
    { to: '/library', label: 'Bibliothek', Icon: BookOpen },
    { to: '/planner', label: 'Plan', Icon: CalendarDays },
    { to: '/cart', label: 'Einkauf', Icon: ShoppingBasket },
    { to: '/community', label: 'Community', Icon: Users },
];

// Desktop: Link-Feld, das aus dem Rezept-Button nach links über die Nav herauswächst. Bleibt gemountet, damit Öffnen/Schließen per Transition
// unterbrechbar ist; geschlossen ist es inert. Extraktion läuft auf der Startseite (?url=…).
const PasteForm = ({
    open,
    onClose,
    className,
}: {
    open: boolean;
    onClose: () => void;
    className: string; // Position relativ zum Rezept-Button
}) => {
    const navigate = useNavigate();
    const [url, setUrl] = useState('');
    const input = useRef<HTMLInputElement>(null);

    // Nur das sichtbare Exemplar fokussieren (Desktop- und Mobil-Header sind beide im DOM).
    useEffect(() => {
        if (open && input.current?.offsetParent) input.current.focus();
    }, [open]);

    return (
        <form
            data-open={open}
            inert={!open}
            onSubmit={(e) => {
                e.preventDefault();
                const u = url.trim();
                if (!u) return;
                navigate(`/?url=${encodeURIComponent(u)}`);
                setUrl('');
                onClose();
            }}
            onKeyDown={(e) => {
                if (e.key !== 'Escape') return;
                // Fokus zurück auf den Button, aus dem das Feld kam.
                (
                    e.currentTarget.nextElementSibling as HTMLElement | null
                )?.focus();
                onClose();
            }}
            className={`paste-pop flex h-11 items-center gap-2 rounded-md border border-border-strong bg-bg py-1 pr-1 pl-3 focus-within:border-primary ${className}`}
        >
            <LinkIcon
                size={18}
                strokeWidth={1.5}
                className="shrink-0 text-text-muted"
                aria-hidden
            />
            <input
                ref={input}
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-label="Rezept-Link"
                placeholder="Link einfügen…"
                className="min-w-0 flex-1 bg-transparent font-mono text-sm text-text outline-none placeholder:text-text-subtle"
            />
            <button
                type="submit"
                aria-label="Rezept extrahieren"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm bg-primary text-bg hover:bg-primary-soft"
            >
                <ArrowRight size={18} aria-hidden />
            </button>
        </form>
    );
};

// Mobil: schwebendes Dock. Der erhöhte Rezept-Button morpht in das Link-Feld:
// Kreis → Pill über die ganze Dockbreite, + dreht sich zum ×, Tabs weichen zur Seite.
// Bewegung komplett in CSS (.dock-* in index.css), gesteuert über data-open.
const MobileDock = () => {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [url, setUrl] = useState('');
    const input = useRef<HTMLInputElement>(null);
    const fab = useRef<HTMLButtonElement>(null);

    const show = () => {
        // Synchron committen und fokussieren, solange der Tap noch läuft:
        // nur so öffnet iOS die Tastatur.
        flushSync(() => setOpen(true));
        input.current?.focus();
    };
    const hide = (refocus = false) => {
        setOpen(false);
        if (refocus) fab.current?.focus();
    };

    const tab =
        (side: 'l' | 'r') =>
        ({ to, label, Icon }: (typeof TABS)[number]) => (
            <NavLink
                key={to}
                to={to}
                data-side={side}
                className={({ isActive }) =>
                    `dock-tab flex h-14 flex-col items-center justify-center gap-1 ${
                        isActive ? 'text-primary' : 'text-text-muted'
                    }`
                }
            >
                {({ isActive }) => (
                    <>
                        <span
                            className={`flex h-7 w-11 items-center justify-center rounded-full ${
                                isActive ? 'bg-elevated' : ''
                            }`}
                        >
                            <Icon size={20} strokeWidth={1.5} aria-hidden />
                        </span>
                        <span
                            className={`label-mono text-[10px] tracking-normal ${
                                isActive ? 'text-text' : ''
                            }`}
                        >
                            {label}
                        </span>
                    </>
                )}
            </NavLink>
        );

    return (
        <>
            {/* Abdunkeln; Tippen daneben schließt. */}
            <div
                aria-hidden
                onClick={() => hide()}
                className={`fixed inset-0 z-20 bg-black/50 transition-opacity duration-300 md:hidden ${
                    open ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
            />
            <div
                data-open={open}
                className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 md:hidden"
            >
                <nav
                    aria-label="Hauptnavigation"
                    inert={open}
                    className="grid h-15 grid-cols-5 items-center rounded-full border border-border-strong bg-surface/90 px-1 shadow-lg shadow-black/50 backdrop-blur-md"
                >
                    {TABS.slice(0, 2).map(tab('l'))}
                    <span />
                    {TABS.slice(2).map(tab('r'))}
                </nav>

                {/* Ring in Hintergrundfarbe: schneidet den Button optisch aus dem Dock. */}
                <span
                    aria-hidden
                    className="dock-halo absolute -top-7 left-[calc(50%-2.125rem)] size-17 rounded-full bg-bg"
                />

                <form
                    inert={!open}
                    onSubmit={(e) => {
                        e.preventDefault();
                        const u = url.trim();
                        if (!u) return;
                        navigate(`/?url=${encodeURIComponent(u)}`);
                        setUrl('');
                        hide();
                    }}
                    onKeyDown={(e) => e.key === 'Escape' && hide(true)}
                    className="dock-morph absolute inset-x-0 bottom-0 h-21"
                >
                    <div className="dock-field absolute inset-x-0 bottom-0 flex h-15 items-center gap-2 rounded-full border border-primary pr-14 pl-14">
                        <input
                            ref={input}
                            type="url"
                            required
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            aria-label="Rezept-Link"
                            placeholder="Link einfügen…"
                            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-text outline-none placeholder:text-text-subtle"
                        />
                    </div>
                    {/* Lime-Hälfte des Buttons: gleitet nach rechts und wird zum Absenden-Button. */}
                    <button
                        type="submit"
                        aria-label="Rezept extrahieren"
                        className="dock-blob absolute top-0 left-[calc(50%-1.875rem)] flex size-15 cursor-pointer items-center justify-center rounded-full bg-primary text-bg"
                    >
                        <ArrowRight size={26} aria-hidden />
                    </button>
                </form>

                <button
                    ref={fab}
                    onClick={() => (open ? hide(true) : show())}
                    aria-expanded={open}
                    aria-label={
                        open
                            ? 'Link-Feld schließen'
                            : 'Rezept per Link hinzufügen'
                    }
                    className="dock-fab absolute -top-6 left-[calc(50%-1.875rem)] flex size-15 cursor-pointer items-center justify-center rounded-full"
                >
                    <Plus size={28} strokeWidth={2} aria-hidden />
                </button>
            </div>
        </>
    );
};

const Header = () => {
    const { user, logout } = useAuth();
    const [pasteOpen, setPasteOpen] = useState(false);

    const brand = (
        <Link
            to={user ? '/library' : '/'}
            className="flex items-center gap-2.5 text-text"
        >
            {/* ponytail: inline statt <img>, damit das Logo der Akzentfarbe folgt */}
            <svg
                viewBox="0 0 64 64"
                width={32}
                height={32}
                aria-hidden
                className="text-bg"
            >
                <rect width="64" height="64" rx="16" className="fill-primary" />
                <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M18 14h19a10.5 10.5 0 0 1 0 21H25v13.5a1.5 1.5 0 0 1-1.5 1.5H18a1.5 1.5 0 0 1-1.5-1.5v-33A1.5 1.5 0 0 1 18 14Zm7 7.2v6.6h8.7a3.3 3.3 0 0 0 0-6.6H25Z"
                />
                <path fill="currentColor" d="M28 37.4h9.8L47.5 50h-9.8L28 37.4Z" />
            </svg>
            <span className="text-xl font-bold tracking-tight">Redukt</span>
        </Link>
    );

    if (!user)
        return (
            <header className="flex items-center justify-between border-b border-border bg-surface px-5 py-3 md:px-8">
                {brand}
                <Link
                    to="/login"
                    className="flex h-11 items-center rounded-md border border-border-strong px-4 font-medium text-text hover:bg-elevated"
                >
                    Anmelden
                </Link>
            </header>
        );

    const close = () => setPasteOpen(false);
    // Icon-Wechsel Link ↔ X als Überblendung im selben Grid-Feld statt hartem Tausch.
    const swap = (shown: boolean) =>
        `col-start-1 row-start-1 transition-[opacity,scale] duration-150 ease-(--ease-out) ${
            shown ? '' : 'scale-75 opacity-0'
        }`;
    const pasteToggle = (
        <div className="relative">
            <PasteForm
                open={pasteOpen}
                onClose={close}
                className="absolute inset-y-0 right-full my-auto mr-2 w-[min(34rem,calc(100vw-24rem))]"
            />
            <button
                onClick={() => setPasteOpen((o) => !o)}
                aria-expanded={pasteOpen}
                aria-label={
                    pasteOpen
                        ? 'Link-Feld schließen'
                        : 'Rezept per Link hinzufügen'
                }
                className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-primary px-3 font-medium text-bg hover:bg-primary-soft"
            >
                <span className="grid">
                    <LinkIcon
                        size={20}
                        aria-hidden
                        className={swap(!pasteOpen)}
                    />
                    <X size={20} aria-hidden className={swap(pasteOpen)} />
                </span>
                <span>Rezept</span>
            </button>
        </div>
    );
    // Was das Feld überdeckt, blendet aus und ist solange nicht bedienbar.
    const covered = `transition-opacity duration-150 ${pasteOpen ? 'opacity-0' : ''}`;

    const logoutButton = (
        <button
            onClick={logout}
            aria-label="Abmelden"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-muted hover:text-danger"
        >
            <LogOut size={20} strokeWidth={1.5} aria-hidden />
        </button>
    );

    return (
        <>
            <div className="sticky top-0 z-20">
                {/* Desktop: Topbar mit Labels */}
                <header className="hidden items-center gap-x-8 border-b border-border bg-surface px-8 py-3 md:flex">
                    {brand}
                    <nav
                        aria-label="Hauptnavigation"
                        inert={pasteOpen}
                        className={`ml-auto flex flex-wrap gap-1 ${covered}`}
                    >
                        {TABS.map(({ to, label, Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={({ isActive }) =>
                                    `flex h-10 items-center gap-2 rounded-sm px-3 ${
                                        isActive
                                            ? 'bg-elevated text-text'
                                            : 'text-text-muted hover:text-text'
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <Icon
                                            size={18}
                                            strokeWidth={1.5}
                                            className={
                                                isActive ? 'text-primary' : ''
                                            }
                                            aria-hidden
                                        />
                                        {label}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>
                    <div className="flex items-center gap-1">
                        {pasteToggle}
                        {logoutButton}
                    </div>
                </header>

                {/* Mobil: schmale Topbar */}
                <header className="flex h-14 items-center gap-1 border-b border-border bg-surface px-4 md:hidden">
                    <div className="flex-1">{brand}</div>
                    {logoutButton}
                </header>
            </div>

            <MobileDock />
        </>
    );
};

export default Header;
