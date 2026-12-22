import { useEffect, useState, useRef } from 'react';
import { getCart, setCart } from '../api/cart';
import type { Ingredient } from '../api/recipes';
import { Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import SortableItem from '../components/SortableItem';
import { AISLES, AISLE_ORDER, aisleOf } from '../utils/aisles';
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CartSkeleton } from '../components/Skeletons';

// Stabile Client-IDs pro Eintrag: Namen sind nicht eindeutig (Mehl 500 g + Mehl 1 kg).
// ponytail: an Objekt-Identität gebunden — nach jeder Server-Antwort neue IDs (Remount), reicht.
const ids = new WeakMap<Ingredient, string>();
const idOf = (i: Ingredient) => {
    if (!ids.has(i)) ids.set(i, crypto.randomUUID());
    return ids.get(i)!;
};

const Cart = () => {
    const [items, setItems] = useState<Ingredient[]>([]);
    // Immer der aktuelle Stand — Handler aus älteren Renders sehen sonst veraltete items.
    const itemsRef = useRef(items);
    const saveSeq = useRef(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const modalRef = useRef<HTMLDialogElement>(null);
    // Offener Rückgängig-Toast. Eigene IDs statt fester ID: dismiss + sofortiges toast() mit
    // derselben ID würde den neuen Toast gleich wieder entfernen.
    const undoToast = useRef<string | number | undefined>(undefined);
    const [grouped, setGrouped] = useState(() => {
        try {
            return localStorage.getItem('cartGrouped') === '1';
        } catch {
            return false;
        }
    });

    const toggleGrouped = () => {
        setGrouped(!grouped);
        try {
            localStorage.setItem('cartGrouped', grouped ? '0' : '1');
        } catch {
            /* ignore: nur Komfort */
        }
    };

    useEffect(() => {
        getCart()
            .then((cart) => {
                itemsRef.current = cart;
                setItems(cart);
            })
            .catch((e) => setError((e as Error).message))
            .finally(() => setLoading(false));
    }, []);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            save((cur) =>
                arrayMove(
                    cur,
                    cur.findIndex((i) => idOf(i) === active.id),
                    cur.findIndex((i) => idOf(i) === over.id),
                ),
            );
        }
    };

    // Optimistisch speichern; bei Fehler zurückrollen. Jede neue Änderung schließt einen offenen
    // Rückgängig-Toast — „Rückgängig“ stellt also immer genau den Stand vor der letzten Änderung her.
    // Nur die Antwort der jüngsten Speicherung übernehmen, ältere würden neuere Änderungen überschreiben.
    const update = (next: Ingredient[]) => {
        itemsRef.current = next;
        setItems(next);
    };
    const save = async (
        change: (cur: Ingredient[]) => Ingredient[],
    ): Promise<boolean> => {
        const prev = itemsRef.current;
        const next = change(prev);
        const seq = ++saveSeq.current;
        if (undoToast.current !== undefined) toast.dismiss(undoToast.current);
        update(next);
        try {
            const saved = await setCart(next);
            if (seq === saveSeq.current) update(saved);
            return true;
        } catch (e) {
            if (seq === saveSeq.current) update(prev);
            toast.error('Einkaufsliste nicht gespeichert', {
                description: (e as Error).message,
            });
            return false;
        }
    };

    // Löschen ohne Rückfrage, dafür mit Rückgängig im Toast.
    const removeWithUndo = async (
        change: (cur: Ingredient[]) => Ingredient[],
        message: string,
    ) => {
        const before = itemsRef.current;
        if (!(await save(change))) return;
        undoToast.current = toast(message, {
            action: { label: 'Rückgängig', onClick: () => save(() => before) },
        });
    };

    const addItem = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const name = String(data.get('name')).trim();
        const amount = String(data.get('amount')).trim();
        const unit = String(data.get('unit')).trim();
        if (!name) return;
        form.reset();
        closeModal();
        const ok = await save((cur) => [
            ...cur,
            {
                name,
                amount: amount ? Number(amount) : null,
                unit: unit || null,
            },
        ]);
        if (ok) toast.success(`${name} hinzugefügt`);
    };

    const openModal = () => {
        modalRef.current?.showModal();
    };

    const closeModal = () => {
        modalRef.current?.close();
    };

    const renderItem = (ing: Ingredient) => (
        <SortableItem
            key={idOf(ing)}
            id={idOf(ing)}
            {...ing}
            onAisleChange={
                grouped
                    ? (aisle) =>
                          save((cur) =>
                              cur.map((it) =>
                                  it === ing ? { ...it, aisle } : it,
                              ),
                          )
                    : undefined
            }
            onRemove={() =>
                removeWithUndo(
                    (cur) => cur.filter((it) => it !== ing),
                    `${ing.name} entfernt`,
                )
            }
        />
    );

    if (loading) return <CartSkeleton />;

    const field =
        'h-12 rounded-md border border-border-strong bg-bg px-3 text-text outline-none placeholder:text-text-subtle focus:border-primary';
    const segment = (active: boolean) =>
        `h-9 cursor-pointer rounded-sm text-sm ${
            active ? 'bg-border font-medium text-text' : 'text-text-muted hover:text-text'
        }`;

    return (
        <div className="flex w-full max-w-2xl flex-col gap-4 px-5 py-6">
            <div className="flex items-center gap-2">
                <h1 className="min-w-0 flex-1 text-2xl font-bold tracking-tight md:text-3xl">
                    Einkaufsliste
                </h1>
                {items.length > 0 && (
                    <button
                        onClick={() =>
                            removeWithUndo(() => [], 'Einkaufsliste geleert')
                        }
                        className="flex h-11 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm text-text-muted hover:text-danger"
                    >
                        <Trash2 size={18} strokeWidth={1.5} aria-hidden />
                        <span className="max-md:sr-only">Alles löschen</span>
                    </button>
                )}
                <button
                    onClick={openModal}
                    aria-label="Zutat hinzufügen"
                    className="flex size-11 cursor-pointer items-center justify-center rounded-md bg-primary text-bg hover:bg-primary-soft"
                >
                    <Plus size={20} aria-hidden />
                </button>
            </div>

            {items.length > 0 && (
                <div
                    role="radiogroup"
                    aria-label="Sortierung"
                    className="grid grid-cols-2 rounded-md border border-border bg-surface p-[3px]"
                >
                    <button
                        role="radio"
                        aria-checked={!grouped}
                        onClick={() => grouped && toggleGrouped()}
                        className={segment(!grouped)}
                    >
                        Eigene Reihenfolge
                    </button>
                    <button
                        role="radio"
                        aria-checked={grouped}
                        onClick={() => !grouped && toggleGrouped()}
                        className={segment(grouped)}
                    >
                        Nach Kategorie
                    </button>
                </div>
            )}

            {error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}

            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={items.map(idOf)}
                    strategy={verticalListSortingStrategy}
                >
                    {items.length === 0 ? (
                        <p className="text-text-muted">
                            Deine Einkaufsliste ist leer.
                        </p>
                    ) : grouped ? (
                        AISLE_ORDER.map((id) => {
                            const group = items.filter(
                                (ing) => aisleOf(ing) === id,
                            );
                            if (group.length === 0) return null;
                            return (
                                <section key={id}>
                                    <h2 className="label-mono mb-1">
                                        {AISLES.find((a) => a.id === id)?.label}
                                    </h2>
                                    <ul className="flex flex-col">
                                        {group.map(renderItem)}
                                    </ul>
                                </section>
                            );
                        })
                    ) : (
                        <ul className="flex flex-col">{items.map(renderItem)}</ul>
                    )}
                </SortableContext>
            </DndContext>

            <dialog
                ref={modalRef}
                onClick={(e) => {
                    if (e.target === modalRef.current) closeModal();
                }}
                data-sheet
                className="mx-auto mt-auto mb-0 hidden w-full max-w-md flex-col gap-3 rounded-t-xl border-t border-border-strong bg-surface px-5 pt-3 pb-7 text-text open:flex backdrop:bg-black/60 md:m-auto md:w-[90%] md:rounded-xl md:border md:p-5"
            >
                <span
                    aria-hidden
                    className="h-1 w-10 self-center rounded-full bg-border-strong md:hidden"
                />
                <form onSubmit={addItem} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold">Zutat hinzufügen</h2>
                        <button
                            type="button"
                            onClick={closeModal}
                            aria-label="Schließen"
                            className="flex size-11 cursor-pointer items-center justify-center rounded-md text-text-muted hover:text-text"
                        >
                            <X size={20} strokeWidth={1.5} aria-hidden />
                        </button>
                    </div>
                    <input
                        name="name"
                        type="text"
                        placeholder="Zutat"
                        aria-label="Zutat"
                        required
                        autoFocus
                        className={field}
                    />
                    <div className="flex gap-2">
                        <input
                            name="amount"
                            type="number"
                            step="any"
                            min="0"
                            placeholder="Menge"
                            aria-label="Menge"
                            className={`${field} w-1/2 min-w-0 font-mono`}
                        />
                        <input
                            name="unit"
                            type="text"
                            placeholder="Einheit"
                            aria-label="Einheit"
                            className={`${field} w-1/2 min-w-0 font-mono`}
                        />
                    </div>
                    <button
                        type="submit"
                        className="mt-1 h-12 cursor-pointer rounded-md bg-primary font-bold text-bg hover:bg-primary-soft"
                    >
                        Hinzufügen
                    </button>
                </form>
            </dialog>
        </div>
    );
};

export default Cart;
