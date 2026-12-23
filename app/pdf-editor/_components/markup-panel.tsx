"use client";

import { ArrowUpRight, CheckSquare, ChevronDownSquare, Circle, Eraser, Highlighter, Link, Minus, MousePointer2, PenLine, Square, StickyNote, Strikethrough, TextCursorInput, Trash2, Underline, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Mark } from "@/lib/pdf/markup";
import { cn } from "@/lib/utils";
import type { MarkStyle, MarkTool } from "./markup-layer";

const SELECT: [MarkTool, string, LucideIcon] = ["select", "Move", MousePointer2];
const SETS: Record<string, { tools: [MarkTool, string, LucideIcon][]; hint: string }> = {
    markup: {
        tools: [["highlight", "Highlight", Highlighter], ["underline", "Underline", Underline], ["strike", "Strike out", Strikethrough], ["pen", "Pen", PenLine], ["line", "Line", Minus], ["arrow", "Arrow", ArrowUpRight], ["rect", "Rectangle", Square], ["ellipse", "Ellipse", Circle], ["cover", "White out", Eraser], SELECT],
        hint: "Drag on the page. Highlight, underline and strike out snap to the words.",
    },
    notes: { tools: [["note", "Note", StickyNote], ["link", "Link", Link], SELECT], hint: "Click to pin a note, or drag over the area that should be a link." },
    "make-form": { tools: [["textfield", "Text field", TextCursorInput], ["checkbox", "Checkbox", CheckSquare], ["dropdown", "Dropdown", ChevronDownSquare], SELECT], hint: "Drag on the page to set the size. Click once for a checkbox." },
};
const SWATCHES = ["#facc15", "#4ade80", "#60a5fa", "#f472b6", "#ef4444", "#111827"];
const COLOURED: MarkTool[] = ["highlight", "underline", "strike", "pen", "line", "arrow", "rect", "ellipse", "note"];
const LINED: MarkTool[] = ["underline", "strike", "pen", "line", "arrow", "rect", "ellipse"];

export function firstMarkTool(set: string): MarkTool {
    return SETS[set]?.tools[0][0] ?? "select";
}

export function MarkupPanel({
    set,
    tool,
    style,
    marks,
    selected,
    busy,
    onTool,
    onStyle,
    onChange,
    onSelect,
    onRemove,
    onApply,
}: {
    set: string;
    tool: MarkTool;
    style: MarkStyle;
    marks: Mark[];
    selected: string | null;
    busy: boolean;
    onTool: (tool: MarkTool) => void;
    onStyle: (style: Partial<MarkStyle>) => void;
    onChange: (mark: Mark) => void;
    onSelect: (id: string | null) => void;
    onRemove: (id: string) => void;
    onApply: () => void;
}) {
    const { tools, hint } = SETS[set];
    const chosen = marks.find((m) => m.id === selected);
    const kind = tool === "select" ? (chosen?.kind ?? "select") : tool;
    const written = marks.filter((m) => ["note", "link", "textfield", "checkbox", "dropdown"].includes(m.kind));

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Markup tools">
                {tools.map(([id, name, Icon]) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={tool === id}
                        onClick={() => onTool(id)}
                        className={cn(
                            "flex flex-col items-center gap-1.5 rounded-lg border px-1 py-2.5 text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                            tool === id && "border-foreground bg-accent text-foreground",
                        )}
                    >
                        <Icon className="size-4" /> {name}
                    </button>
                ))}
            </div>
            <p className="text-sm text-muted-foreground">{tool === "select" ? "Drag a mark to move it. Press Delete to remove it." : hint}</p>
            {COLOURED.includes(kind) ? (
                <div className="space-y-2">
                    <Label htmlFor="pdf-mark-color">Colour</Label>
                    <div className="flex items-center gap-2">
                        {SWATCHES.map((color) => (
                            <button key={color} type="button" aria-label={`Colour ${color}`} aria-pressed={style.color === color} onClick={() => onStyle({ color })} className={cn("size-7 rounded-full border outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring", style.color === color && "ring-2 ring-foreground")} style={{ backgroundColor: color }} />
                        ))}
                        <Input id="pdf-mark-color" type="color" className="ml-auto h-8 w-12 p-1" value={style.color} onChange={(e) => onStyle({ color: e.target.value })} />
                    </div>
                </div>
            ) : null}
            {LINED.includes(kind) ? (
                <div className="space-y-2">
                    <Label htmlFor="pdf-mark-width">Thickness, {style.width} pt</Label>
                    <input id="pdf-mark-width" type="range" min={0.5} max={20} step={0.5} value={style.width} onChange={(e) => onStyle({ width: Number(e.target.value) })} className="w-full accent-foreground" />
                </div>
            ) : null}
            {COLOURED.includes(kind) && kind !== "note" ? (
                <div className="space-y-2">
                    <Label htmlFor="pdf-mark-opacity">Opacity, {Math.round(style.opacity * 100)}%</Label>
                    <input id="pdf-mark-opacity" type="range" min={0.1} max={1} step={0.05} value={style.opacity} onChange={(e) => onStyle({ opacity: Number(e.target.value) })} className="w-full accent-foreground" />
                </div>
            ) : null}
            {kind === "rect" || kind === "ellipse" ? (
                <div className="flex items-center justify-between">
                    <Label htmlFor="pdf-mark-fill">Fill</Label>
                    <Switch id="pdf-mark-fill" checked={Boolean(style.fill)} onCheckedChange={(fill) => onStyle({ fill })} />
                </div>
            ) : null}
            {written.length ? (
                <ul className="space-y-3">
                    {written.map((mark) => (
                        <li key={mark.id} className={cn("space-y-2 rounded-lg border p-3", selected === mark.id && "border-foreground")}>
                            <div className="flex items-center justify-between">
                                <Label htmlFor={`pdf-mark-${mark.id}`} className="text-xs text-muted-foreground">
                                    {{ note: "Note", link: "Link address", textfield: "Text field name", checkbox: "Checkbox name", dropdown: "Dropdown name" }[mark.kind as string]}, page {mark.page + 1}
                                </Label>
                                <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove" onClick={() => onRemove(mark.id)}><Trash2 className="size-4" /></Button>
                            </div>
                            {mark.kind === "note" ? (
                                <Textarea id={`pdf-mark-${mark.id}`} rows={3} value={mark.text} onFocus={() => onSelect(mark.id)} onChange={(e) => onChange({ ...mark, text: e.target.value })} />
                            ) : (
                                <Input id={`pdf-mark-${mark.id}`} value={mark.text} placeholder={mark.kind === "link" ? "https://example.com" : undefined} onFocus={() => onSelect(mark.id)} onChange={(e) => onChange({ ...mark, text: e.target.value })} />
                            )}
                            {mark.kind === "dropdown" ? <Textarea aria-label="Choices, one per line" placeholder="One choice per line" rows={3} value={mark.options ?? ""} onChange={(e) => onChange({ ...mark, options: e.target.value })} /> : null}
                        </li>
                    ))}
                </ul>
            ) : null}
            <Button type="button" className="w-full" disabled={busy || !marks.length} onClick={onApply}>
                {marks.length ? `Apply ${marks.length} change${marks.length === 1 ? "" : "s"}` : "Apply"}
            </Button>
        </div>
    );
}
