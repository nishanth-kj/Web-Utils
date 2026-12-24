"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { useText } from "@/components/layout/page-text";
import { Input } from "@/components/ui/input";

export interface PaletteGroup {
    label: string;
    items: { kind: string; name: string; symbol: ReactNode }[];
}

const DRAG_TYPE = "application/x-board-part";

/** Lets parts be dragged from the panel onto the canvas. */
export function boardDropHandlers(onAdd: (kind: string, at: { x: number; y: number }) => void) {
    return {
        onDragOver: (event: DragEvent) => {
            if (event.dataTransfer.types.includes(DRAG_TYPE)) event.preventDefault();
        },
        onDrop: (event: DragEvent) => {
            const kind = event.dataTransfer.getData(DRAG_TYPE);
            if (!kind) return;
            event.preventDefault();
            onAdd(kind, { x: event.clientX, y: event.clientY });
        },
    };
}

/** Every part, by group, with search. Click adds a part; dragging places it. */
export function PartsPanel({ groups, onAdd }: { groups: PaletteGroup[]; onAdd: (kind: string) => void }) {
    const tx = useText();
    const [query, setQuery] = useState("");
    const words = query.trim().toLowerCase();
    // English names match too, so "resistor" works on a translated page.
    const shown = groups
        .map((group) => ({ ...group, items: words ? group.items.filter((item) => `${tx(item.name)} ${item.name} ${item.kind}`.toLowerCase().includes(words)) : group.items }))
        .filter((group) => group.items.length);

    return (
        <>
            <div className="relative p-2 pb-1">
                <Search className="pointer-events-none absolute left-4.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tx("Search parts")} aria-label={tx("Search parts")} className="h-8 pl-8 text-xs" />
            </div>
            <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2" role="toolbar" aria-label={tx("Add a part")}>
                {shown.map((group) => (
                    <div key={group.label}>
                        <p className="px-1 pb-1 pt-2 text-[11px] font-medium text-muted-foreground">{tx(group.label)}</p>
                        <div className="grid grid-cols-2 gap-1">
                            {group.items.map((item) => (
                                <button
                                    key={item.kind}
                                    type="button"
                                    draggable
                                    onDragStart={(event) => {
                                        event.dataTransfer.setData(DRAG_TYPE, item.kind);
                                        event.dataTransfer.effectAllowed = "copy";
                                    }}
                                    onClick={() => onAdd(item.kind)}
                                    title={tx("Add: {0}", tx(item.name))}
                                    className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border border-transparent px-1 py-1.5 text-center text-[11px] leading-tight hover:border-border hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    <span className="flex h-8 items-center justify-center text-muted-foreground">{item.symbol}</span>
                                    {tx(item.name)}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
                {!shown.length ? <p className="px-1 py-6 text-center text-xs text-muted-foreground">{tx("No part has that name.")}</p> : null}
            </div>
        </>
    );
}
