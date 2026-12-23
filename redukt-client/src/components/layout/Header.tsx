import logo from '/src/assets/redukt-mark.svg';
import { useEffect, useRef, useState } from 'react';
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

// Link-Feld, das aus dem Rezept-Button nach links herauswächst (Desktop: über die Nav,
// Mobil: über das Logo). Bleibt gemountet, damit Öffnen/Schließen per Transition
// unterbrechbar ist; geschlossen ist es inert. Extraktion läuft auf der Startseite (?url=…).
const PasteForm = ({
    open,
    onClose,
    className,
    fromBottom = false,
}: {
    open: boolean;
    onClose: () => void;
    className: string; // Position: wächst aus dem Button heraus (Desktop) bzw. über dem Dock (Mobil)
    fromBottom?: boolean;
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
            data-from={fromBottom ? 'bottom' : undefined}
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

const Header = () => {
    const { user, logout } = useAuth();
    const [pasteOpen, setPasteOpen] = useState(false);

    const brand = (
        <Link
            to={user ? '/library' : '/'}
            className="flex items-center gap-2.5 text-text"
        >
            <img src={logo} width={32} height={32} alt="" />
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

    const dockTab = ({ to, label, Icon }: (typeof TABS)[number]) => (
        <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
                `flex h-14 flex-col items-center justify-center gap-1 ${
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

            {/* Mobil: schwebendes Dock, Rezept-Button erhöht in der Mitte */}
            <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 md:hidden">
                <nav
                    aria-label="Hauptnavigation"
                    className="relative grid grid-cols-5 rounded-full border border-border-strong bg-surface/90 px-1 shadow-lg shadow-black/50 backdrop-blur-md"
                >
                    {TABS.slice(0, 2).map(dockTab)}
                    <div className="flex justify-center">
                        <PasteForm
                            open={pasteOpen}
                            onClose={close}
                            fromBottom
                            className="absolute inset-x-0 bottom-full mb-6 h-12 shadow-lg shadow-black/50"
                        />
                        <button
                            onClick={() => setPasteOpen((o) => !o)}
                            aria-expanded={pasteOpen}
                            aria-label={
                                pasteOpen
                                    ? 'Link-Feld schließen'
                                    : 'Rezept per Link hinzufügen'
                            }
                            className="-mt-6 flex size-15 cursor-pointer items-center justify-center rounded-full bg-primary text-bg shadow-lg shadow-primary/20 ring-4 ring-bg hover:bg-primary-soft"
                        >
                            <span className="grid">
                                <Plus
                                    size={28}
                                    strokeWidth={2}
                                    aria-hidden
                                    className={swap(!pasteOpen)}
                                />
                                <X
                                    size={26}
                                    strokeWidth={2}
                                    aria-hidden
                                    className={swap(pasteOpen)}
                                />
                            </span>
                        </button>
                    </div>
                    {TABS.slice(2).map(dockTab)}
                </nav>
            </div>
        </>
    );
};

export default Header;
