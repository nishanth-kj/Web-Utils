"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, FlipVertical2, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PagePlan } from "@/lib/pdf/page-edits";

/** Actions on the pages ticked in the page strip. */
export function PagesPanel({
    count,
    selected,
    busy,
    onSelect,
    onArrange,
    onExtract,
}: {
    count: number;
    selected: ReadonlySet<number>;
    busy: boolean;
    onSelect: (pages: number[]) => void;
    /** `select` lists the positions to keep ticked afterwards. */
    onArrange: (plan: PagePlan[], message: string, select?: number[]) => void;
    onExtract: (separate: boolean) => void;
}) {
    const [range, setRange] = useState("");
    const [error, setError] = useState<string | null>(null);
    const all = Array.from({ length: count }, (_, i) => i);
    const picked = all.filter((i) => selected.has(i));
    const none = picked.length === 0;
    const label = `${picked.length} page${picked.length === 1 ? "" : "s"}`;

    const selectRange = async () => {
        try {
            const { pages } = await import("@/lib/pdf/more");
            onSelect(pages(range, count, "none"));
            setError(null);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "Use page numbers such as 1-3, 5.");
        }
    };

    const rotate = (by: number) => onArrange(all.map((index) => ({ index, rotate: selected.has(index) ? by : 0 })), `Rotated ${label}.`, picked);

    const shift = (by: -1 | 1) => {
        const order = [...all];
        for (const i of by < 0 ? picked : [...picked].reverse()) {
            const at = order.indexOf(i), to = at + by;
            if (to < 0 || to >= count || selected.has(order[to])) continue;
            [order[at], order[to]] = [order[to], order[at]];
        }
        onArrange(order.map((index) => ({ index, rotate: 0 })), `Moved ${label}.`, picked.map((i) => order.indexOf(i)));
    };

    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="pdf-range">Select pages</Label>
                <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        void selectRange();
                    }}
                >
                    <Input id="pdf-range" value={range} placeholder="1-3, 5, 8-" onChange={(e) => setRange(e.target.value)} />
                    <Button type="submit" variant="outline">Select</Button>
                </form>
                {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
                <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => onSelect(all)}>All</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => onSelect(all.filter((i) => i % 2 === 0))}>Odd</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => onSelect(all.filter((i) => i % 2 === 1))}>Even</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => onSelect([])}>None</Button>
                </div>
            </div>
            <p className="text-sm text-muted-foreground" aria-live="polite">
                {none ? "Tick pages to change them, or drag a page to move it." : `${label} selected.`}
            </p>
            <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => rotate(-90)}><RotateCcw className="size-4" /> Rotate left</Button>
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => rotate(90)}><RotateCw className="size-4" /> Rotate right</Button>
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => shift(-1)}><ArrowUp className="size-4" /> Move earlier</Button>
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => shift(1)}><ArrowDown className="size-4" /> Move later</Button>
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy || none}
                    onClick={() => onArrange(all.flatMap((index) => (selected.has(index) ? [{ index, rotate: 0 }, { index, rotate: 0 }] : [{ index, rotate: 0 }])), `Duplicated ${label}.`)}
                >
                    <Copy className="size-4" /> Duplicate
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy || none || picked.length === count}
                    onClick={() => onArrange(all.filter((i) => !selected.has(i)).map((index) => ({ index, rotate: 0 })), `Deleted ${label}. Bookmarks and form fields are not kept when pages are deleted.`)}
                >
                    <Trash2 className="size-4" /> Delete
                </Button>
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => onExtract(false)}><Download className="size-4" /> Extract as PDF</Button>
                <Button type="button" variant="outline" disabled={busy || none} onClick={() => onExtract(true)}><Download className="size-4" /> One PDF each</Button>
            </div>
            <Button type="button" variant="outline" disabled={busy || count < 2} onClick={() => onArrange([...all].reverse().map((index) => ({ index, rotate: 0 })), "Reversed the page order.")}>
                <FlipVertical2 className="size-4" /> Reverse all pages
            </Button>
        </div>
    );
}
