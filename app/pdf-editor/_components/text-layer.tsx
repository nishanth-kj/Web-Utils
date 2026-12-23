"use client";

import { useRef } from "react";
import type { TextItem, TextStyle } from "@/lib/pdf/page-edits";
import { fontCss } from "./text-style-fields";

const clamp = (n: number) => Math.min(99, Math.max(0, n));

/** Sits over the page preview: click to place text, drag or use the arrow keys to move it. */
export function TextLayer({
    items,
    page,
    pageWidth,
    style,
    onPlace,
    onMove,
}: {
    items: TextItem[];
    page: number;
    /** Displayed page width in points, to scale the text like the PDF will. */
    pageWidth: number;
    style: TextStyle;
    onPlace: (x: number, y: number) => void;
    onMove: (id: string, x: number, y: number) => void;
}) {
    const layer = useRef<HTMLDivElement>(null);
    const grab = useRef<{ id: string; dx: number; dy: number } | null>(null);
    const at = (e: { clientX: number; clientY: number }) => {
        const box = layer.current!.getBoundingClientRect();
        return { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 };
    };

    return (
        <div
            ref={layer}
            data-text-layer=""
            className="absolute inset-0 cursor-crosshair overflow-hidden"
            style={{ containerType: "inline-size" }}
            onClick={(e) => {
                if (e.target !== e.currentTarget) return;
                const p = at(e);
                onPlace(clamp(p.x), clamp(p.y));
            }}
        >
            {items.filter((item) => item.page === page).map((item) => (
                <button
                    key={item.id}
                    type="button"
                    aria-label={`Move "${item.text}" with the arrow keys`}
                    className="absolute cursor-move touch-none whitespace-pre text-left outline-1 outline-dashed outline-primary focus-visible:outline-2"
                    style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        ...fontCss(style, pageWidth),
                        // Lines are 1.2 tall in the PDF; pull the first one up by the extra space above it.
                        lineHeight: 1.2,
                        marginTop: "-0.1em",
                    }}
                    onPointerDown={(e) => {
                        const p = at(e);
                        grab.current = { id: item.id, dx: p.x - item.x, dy: p.y - item.y };
                        e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                        if (grab.current?.id !== item.id) return;
                        const p = at(e);
                        onMove(item.id, clamp(p.x - grab.current.dx), clamp(p.y - grab.current.dy));
                    }}
                    onPointerUp={() => (grab.current = null)}
                    onPointerCancel={() => (grab.current = null)}
                    onKeyDown={(e) => {
                        const step = e.shiftKey ? 5 : 0.5;
                        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
                        if (!move) return;
                        e.preventDefault();
                        onMove(item.id, clamp(item.x + move[0]), clamp(item.y + move[1]));
                    }}
                >
                    {item.text || " "}
                </button>
            ))}
        </div>
    );
}
