"use client";

import { useState, type DragEvent } from "react";
import { Circle, Diamond, Image as ImageIcon, Lock, Minus, MoveUpRight, Pencil, Square, Trash2, Type, X, type LucideIcon } from "lucide-react";
import type { DrawEditor } from "@/lib/draw/editor";
import type { DrawElement, ElementType } from "@/lib/draw/elements";
import { INK, type Theme } from "@/lib/draw/render";
import { cn } from "@/lib/utils";
import { CanvasButton, PANEL } from "@/components/tool-kit/canvas-button";
import { useDrawState } from "./use-draw-state";
import { useText } from "@/components/layout/page-text";

const KINDS: Record<ElementType, [string, LucideIcon]> = {
    rectangle: ["Rectangle", Square],
    diamond: ["Diamond", Diamond],
    ellipse: ["Ellipse", Circle],
    arrow: ["Arrow", MoveUpRight],
    line: ["Line", Minus],
    pen: ["Drawing", Pencil],
    text: ["Text", Type],
    image: ["Picture", ImageIcon],
};

const nameOf = (el: DrawElement) => el.text?.trim().split("\n")[0] || KINDS[el.type][0];

/** Everything in the drawing, front first. Click to select, drag to change what covers what. */
export function LayersPanel({ editor, theme, className, onClose }: { editor: DrawEditor; theme: Theme; className?: string; onClose: () => void }) {
    const tx = useText();
    const { elements, selected } = useDrawState(editor);
    const [dragged, setDragged] = useState<string | null>(null);
    const [over, setOver] = useState<string | null>(null);

    const pick = (id: string, add: boolean) => {
        editor.finishText();
        editor.setTool("select");
        if (!add) editor.select([id]);
        else editor.select(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
    };
    const done = () => {
        setDragged(null);
        setOver(null);
    };
    const drop = (e: DragEvent, id: string) => {
        if (!dragged) return;
        e.preventDefault();
        // The canvas behind takes dropped files.
        e.stopPropagation();
        editor.moveLayer(dragged, id);
        done();
    };

    return (
        <aside aria-label={tx("Layers")} className={cn(PANEL, "flex w-60 flex-col p-2", className)}>
            <div className="flex items-center justify-between pl-1">
                <p className="text-xs font-medium text-muted-foreground">{tx("Layers (")}{elements.length})</p>
                <CanvasButton className="size-7" side="top" label={tx("Close layers")} onClick={onClose}><X className="size-4" /></CanvasButton>
            </div>
            {elements.length ? (
                <ul className="min-h-0 overflow-y-auto custom-scrollbar">
                    {elements.toReversed().map((el) => {
                        const Icon = KINDS[el.type][1];
                        const name = nameOf(el);
                        return (
                            <li
                                key={el.id}
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = "move";
                                    e.dataTransfer.setData("text/plain", name);
                                    setDragged(el.id);
                                }}
                                onDragOver={(e) => {
                                    if (!dragged) return;
                                    e.preventDefault();
                                    if (over !== el.id) setOver(el.id);
                                }}
                                onDrop={(e) => drop(e, el.id)}
                                onDragEnd={done}
                                className={cn(
                                    "group flex cursor-grab items-center rounded-lg border border-transparent active:cursor-grabbing",
                                    selected.includes(el.id) ? "bg-primary/10" : "hover:bg-muted",
                                    dragged === el.id && "opacity-40",
                                    over === el.id && dragged !== el.id && "border-primary",
                                )}
                            >
                                <button
                                    type="button"
                                    aria-pressed={selected.includes(el.id)}
                                    onClick={(e) => pick(el.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                                    className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <Icon className="size-3.5 shrink-0" style={{ color: el.type === "image" ? undefined : el.stroke === "ink" ? INK[theme] : el.stroke }} aria-hidden />
                                    <span className="truncate">{name}</span>
                                </button>
                                {el.locked ? (
                                    <Lock className="mx-2 size-3.5 shrink-0 text-muted-foreground" aria-label={tx("Locked")} />
                                ) : (
                                    <CanvasButton
                                        className="size-7 text-muted-foreground opacity-0 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                                        side="left"
                                        label={tx("Delete {0}", name)}
                                        onClick={() => editor.remove([el.id])}
                                    >
                                        <Trash2 className="size-3.5" />
                                    </CanvasButton>
                                )}
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="px-1 py-3 text-xs text-muted-foreground">{tx("Nothing drawn yet.")}</p>
            )}
        </aside>
    );
}
