"use client";

import { useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { PageCanvas } from "./page-canvas";

/** Page thumbnails: click to view, tick to select, drag to reorder. */
export function PageStrip({
    doc,
    current,
    selected,
    disabled,
    onView,
    onToggle,
    onMove,
}: {
    doc: PDFDocumentProxy;
    current: number;
    selected: ReadonlySet<number>;
    disabled: boolean;
    onView: (index: number) => void;
    onToggle: (index: number) => void;
    onMove: (from: number, to: number) => void;
}) {
    const [dragged, setDragged] = useState<number | null>(null);
    const [over, setOver] = useState<number | null>(null);
    const end = () => {
        setDragged(null);
        setOver(null);
    };

    return (
        <ol className="flex gap-3 p-3 lg:flex-col lg:p-4" aria-label="Pages">
            {Array.from({ length: doc.numPages }, (_, i) => (
                <li
                    key={i}
                    draggable={!disabled}
                    onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        setDragged(i);
                    }}
                    onDragOver={(e) => {
                        if (dragged === null) return;
                        e.preventDefault();
                        setOver(i);
                    }}
                    onDrop={(e) => {
                        if (dragged === null) return;
                        e.preventDefault();
                        if (dragged !== i) onMove(dragged, i);
                        end();
                    }}
                    onDragEnd={end}
                    className={cn("group relative w-20 shrink-0 lg:w-full", dragged === i && "opacity-40")}
                >
                    <button
                        type="button"
                        onClick={() => onView(i)}
                        aria-label={`View page ${i + 1}`}
                        aria-current={i === current ? "page" : undefined}
                        className={cn(
                            "block w-full overflow-hidden rounded-md border outline-none transition-shadow hover:ring-2 hover:ring-foreground/20 focus-visible:ring-2 focus-visible:ring-ring",
                            i === current && "border-foreground ring-2 ring-foreground hover:ring-foreground",
                            over === i && dragged !== i && "border-dashed border-primary",
                        )}
                    >
                        <PageCanvas doc={doc} index={i} width={160} label={`Page ${i + 1}`} />
                    </button>
                    <Checkbox
                        checked={selected.has(i)}
                        onCheckedChange={() => onToggle(i)}
                        aria-label={`Select page ${i + 1}`}
                        className={cn("absolute left-1.5 top-1.5 size-5 transition-opacity focus-visible:opacity-100 lg:group-hover:opacity-100", selected.size === 0 && "lg:opacity-0", "border-neutral-400 bg-white shadow-sm data-[state=checked]:border-neutral-900 data-[state=checked]:bg-neutral-900 data-[state=checked]:text-white dark:bg-white dark:data-[state=checked]:bg-neutral-900")}
                    />
                    <p className={cn("mt-1.5 text-center text-xs tabular-nums text-muted-foreground", i === current && "font-medium text-foreground")}>{i + 1}</p>
                </li>
            ))}
        </ol>
    );
}
