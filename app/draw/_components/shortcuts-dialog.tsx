"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TOOLS } from "./toolbar";
import { useText } from "@/components/layout/page-text";

const GROUPS: [string, [string, string][]][] = [
    ["Tools", TOOLS.map((item) => [item.label, item.key.toUpperCase() + (item.digit ? ` or ${item.digit}` : "")])],
    ["Moving around", [
        ["Move the canvas", "Space + drag, or scroll"],
        ["Zoom", "Ctrl + scroll, or pinch"],
        ["Zoom in or out", "Ctrl + / Ctrl −"],
        ["Zoom to 100%", "Ctrl 0"],
        ["Show everything", "Shift 1"],
    ]],
    ["While dragging", [
        ["Square, circle, straight line", "Shift"],
        ["Keep proportions when resizing", "Shift"],
        ["Draw or resize from the centre", "Alt"],
        ["Drag out a copy", "Alt"],
        ["No snapping or connecting", "Ctrl"],
        ["Give up", "Esc"],
    ]],
    ["Editing", [
        ["Write in a shape", "Enter, or double-click"],
        ["Finish writing", "Esc, or click outside"],
        ["Undo / Redo", "Ctrl Z / Ctrl Shift Z"],
        ["Copy, cut, paste", "Ctrl C / X / V"],
        ["Duplicate", "Ctrl D"],
        ["Select everything", "Ctrl A"],
        ["Group / Ungroup", "Ctrl G / Ctrl Shift G"],
        ["Backward / Forward", "[ / ]"],
        ["Move a little / more", "Arrows / Shift + arrows"],
        ["Delete", "Delete"],
    ]],
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const tx = useText();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{tx("Keyboard shortcuts")}</DialogTitle>
                    <DialogDescription>{tx("On a Mac, use Cmd instead of Ctrl and Option instead of Alt.")}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 sm:grid-cols-2">
                    {GROUPS.map(([title, rows]) => (
                        <section key={title}>
                            <h3 className="mb-2 text-sm font-semibold">{tx(title)}</h3>
                            <dl className="space-y-1.5 text-sm">
                                {rows.map(([name, keys]) => (
                                    <div key={name} className="flex items-baseline justify-between gap-4">
                                        <dt className="text-muted-foreground">{name}</dt>
                                        <dd className="text-right font-mono text-xs">{keys}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
