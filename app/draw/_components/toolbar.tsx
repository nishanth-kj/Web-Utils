"use client";

import {
    Circle, Diamond, Eraser, Hand, ImagePlus, Lasso, Lock, LockOpen, Minus, MousePointer2, MoveUpRight, Pencil, Square, Type,
    type LucideIcon,
} from "lucide-react";
import type { DrawEditor, Tool } from "@/lib/draw/editor";
import { cn } from "@/lib/utils";
import { CanvasButton, PANEL } from "@/components/tool-kit/canvas-button";
import { useDrawState } from "./use-draw-state";
import { useText } from "@/components/layout/page-text";

export const TOOLS: { tool: Tool; label: string; key: string; digit?: string; icon: LucideIcon; hint: string }[] = [
    { tool: "select", label: "Select", key: "v", digit: "1", icon: MousePointer2, hint: "Click to select, drag to move. Drag a corner to resize. Double-click a shape to write in it." },
    { tool: "lasso", label: "Lasso select", key: "s", icon: Lasso, hint: "Draw a loop around the things you want to select." },
    { tool: "hand", label: "Move around", key: "h", icon: Hand, hint: "Drag to move around. Holding Space does the same with any tool." },
    { tool: "rectangle", label: "Rectangle", key: "r", digit: "2", icon: Square, hint: "Drag to draw, or click to place one. Hold Shift for a square." },
    { tool: "diamond", label: "Diamond", key: "d", digit: "3", icon: Diamond, hint: "Drag to draw, or click to place one." },
    { tool: "ellipse", label: "Ellipse", key: "o", digit: "4", icon: Circle, hint: "Drag to draw, or click to place one. Hold Shift for a circle." },
    { tool: "arrow", label: "Arrow", key: "a", digit: "5", icon: MoveUpRight, hint: "Drag from one shape to another to connect them. The arrow follows when they move." },
    { tool: "line", label: "Line", key: "l", digit: "6", icon: Minus, hint: "Drag to draw a line, or click where it starts and where it ends." },
    { tool: "pen", label: "Pen", key: "p", digit: "7", icon: Pencil, hint: "Drag to draw freehand." },
    { tool: "text", label: "Text", key: "t", digit: "8", icon: Type, hint: "Click where the text should go, or on a shape to label it." },
    { tool: "eraser", label: "Eraser", key: "e", digit: "0", icon: Eraser, hint: "Drag over anything to erase it." },
];

export function Toolbar({ editor, onPicture }: { editor: DrawEditor; onPicture: () => void }) {
    const tx = useText();
    const { tool, keepTool } = useDrawState(editor);
    return (
        <div role="toolbar" aria-label={tx("Drawing tools")} className={cn(PANEL, "flex flex-wrap items-center gap-0.5 p-1 lg:flex-nowrap")}>
            {TOOLS.map((item) => (
                <span key={item.tool} className="contents">
                    <CanvasButton
                        label={tx(item.label)}
                        shortcut={item.key.toUpperCase() + (item.digit ? ` or ${item.digit}` : "")}
                        active={tool === item.tool}
                        onClick={() => editor.setTool(item.tool)}
                    >
                        <item.icon className="size-4.5" />
                    </CanvasButton>
                    {item.tool === "hand" || item.tool === "text" ? <span className="mx-1 hidden h-6 w-px shrink-0 bg-border lg:block" /> : null}
                </span>
            ))}
            <CanvasButton label={tx("Add a picture")} shortcut="9" onClick={onPicture}>
                <ImagePlus className="size-4.5" />
            </CanvasButton>
            <CanvasButton label={keepTool ? tx("Keep using the same tool: on") : tx("Keep using the same tool: off")} active={keepTool} onClick={editor.toggleKeepTool}>
                {keepTool ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
            </CanvasButton>
        </div>
    );
}
