"use client";

import { useRef, useState } from "react";
import { arrowHead, markBox, moveMark, type Mark, type MarkKind } from "@/lib/pdf/markup";
import { snapToText, type PageLine } from "@/lib/pdf/page-text";
import { cn } from "@/lib/utils";

export type MarkTool = MarkKind | "select";
export type MarkStyle = Pick<Mark, "color" | "width" | "opacity" | "fill">;

const TEXT_MARKS: MarkTool[] = ["highlight", "underline", "strike"];

function Shape({ mark, size }: { mark: Mark; size: { width: number; height: number } }) {
    const at = ([x, y]: [number, number]): [number, number] => [(x / 100) * size.width, (y / 100) * size.height];
    const points = mark.points.map(at);
    const area = (b: { x: number; y: number; w: number; h: number }) => ({ x: (b.x / 100) * size.width, y: (b.y / 100) * size.height, width: (b.w / 100) * size.width, height: (b.h / 100) * size.height });
    const box = area(markBox(mark));
    const line = { stroke: mark.color, strokeWidth: mark.width, strokeOpacity: mark.opacity, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
    const solid = mark.fill ? { ...line, fill: mark.color, fillOpacity: mark.opacity } : line;
    const path = (list: [number, number][]) => `M ${list.map((p) => p.join(" ")).join(" L ")}`;
    const boxes = (mark.boxes?.length ? mark.boxes : [markBox(mark)]).map(area);
    const [start, end] = [points[0], points[points.length - 1]];
    switch (mark.kind) {
        case "highlight":
            return boxes.map((b, i) => <rect key={i} {...b} fill={mark.color} fillOpacity={mark.opacity} style={{ mixBlendMode: "multiply" }} />);
        case "underline":
        case "strike":
            return boxes.map((b, i) => {
                const y = b.y + b.height * (mark.kind === "underline" ? 0.9 : 0.55);
                return <line key={i} x1={b.x} x2={b.x + b.width} y1={y} y2={y} {...line} strokeLinecap="butt" />;
            });
        case "pen":
            return <path d={path(points)} {...line} />;
        case "line":
            return <path d={path([start, end])} {...line} />;
        case "arrow": {
            const [left, right] = arrowHead(start, end, 6 + mark.width * 3);
            return <path d={`${path([start, end])} ${path([left, end, right])}`} {...line} />;
        }
        case "rect":
            return <rect {...box} {...solid} />;
        case "ellipse":
            return <ellipse cx={box.x + box.width / 2} cy={box.y + box.height / 2} rx={box.width / 2} ry={box.height / 2} {...solid} />;
        case "cover":
            return <rect {...box} fill={mark.color} />;
        case "note":
            return (
                <g transform={`translate(${start[0]} ${start[1]})`}>
                    <rect x={1} y={1} width={18} height={18} fill={mark.color} stroke="#333" strokeWidth={0.8} />
                    <path d="M4 6.3h12M4 9.8h12M4 13.3h8" stroke="#333" strokeWidth={1.4} />
                </g>
            );
        case "link":
            return <rect {...box} fill="#2563eb" fillOpacity={0.12} stroke="#2563eb" strokeWidth={1} strokeDasharray="4 3" />;
        default:
            return (
                <g>
                    <rect {...box} fill="#fff" stroke="#6b7280" strokeWidth={1} />
                    {mark.kind === "checkbox" ? null : <text x={box.x + 4} y={box.y + Math.min(14, box.height * 0.7)} fontSize={Math.min(10, box.height * 0.6)} fill="#6b7280">{mark.text || (mark.kind === "dropdown" ? "Dropdown" : "Text field")}</text>}
                </g>
            );
    }
}

/** Drawing surface over the page preview. Marks stay movable until they are applied to the PDF. */
export function MarkupLayer({
    marks,
    page,
    size,
    lines,
    tool,
    style,
    selected,
    onAdd,
    onChange,
    onSelect,
    onRemove,
}: {
    marks: Mark[];
    page: number;
    /** Displayed page size in points. */
    size: { width: number; height: number };
    lines: PageLine[];
    tool: MarkTool;
    style: MarkStyle;
    selected: string | null;
    onAdd: (mark: Mark) => void;
    onChange: (mark: Mark) => void;
    onSelect: (id: string | null) => void;
    onRemove: (id: string) => void;
}) {
    const layer = useRef<SVGSVGElement>(null);
    const [draft, setDraft] = useState<Mark | null>(null);
    const drag = useRef<{ mark: Mark; from: [number, number] } | null>(null);
    const at = (e: React.PointerEvent): [number, number] => {
        const box = layer.current!.getBoundingClientRect();
        const clamp = (n: number) => Math.min(100, Math.max(0, n));
        return [clamp(((e.clientX - box.left) / box.width) * 100), clamp(((e.clientY - box.top) / box.height) * 100)];
    };
    const update = (mark: Mark, p: [number, number]): Mark => {
        if (mark.kind === "pen") return { ...mark, points: [...mark.points, p] };
        const points: Mark["points"] = [mark.points[0], p];
        return TEXT_MARKS.includes(mark.kind) ? { ...mark, points, boxes: snapToText(lines, points[0], p) } : { ...mark, points };
    };
    const finish = () => {
        drag.current = null;
        if (!draft) return;
        setDraft(null);
        const box = markBox({ ...draft, boxes: undefined });
        const [w, h] = [(box.w / 100) * size.width, (box.h / 100) * size.height];
        if (draft.kind === "note") return onAdd(draft);
        if (draft.kind === "checkbox" && w < 8 && h < 8) {
            const [x, y] = draft.points[0];
            return onAdd({ ...draft, points: [[x, y], [x + (14 / size.width) * 100, y + (14 / size.height) * 100]] });
        }
        // Underline and strike need words; a highlight can also cover a plain area such as a scan.
        if ((draft.kind === "underline" || draft.kind === "strike") && !draft.boxes?.length) return;
        const small = draft.kind === "pen" ? false : draft.kind === "line" || draft.kind === "arrow" ? w + h < 4 : !draft.boxes?.length && (w < 4 || h < 4);
        if (!small) onAdd(draft);
    };

    return (
        <svg
            ref={layer}
            data-markup-layer=""
            viewBox={`0 0 ${size.width} ${size.height}`}
            preserveAspectRatio="none"
            className={cn("absolute inset-0 size-full", tool === "select" ? "touch-pan-y" : "touch-none")}
            style={{ cursor: tool === "select" ? "default" : "crosshair" }}
            role="group"
            aria-label="Markup on this page"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                if (tool === "select") return onSelect(null);
                e.currentTarget.setPointerCapture(e.pointerId);
                const p = at(e);
                setDraft({ id: crypto.randomUUID(), page, kind: tool, points: [p, p], ...style, text: "" });
            }}
            onPointerMove={(e) => {
                if (drag.current) {
                    const p = at(e);
                    onChange(moveMark(drag.current.mark, p[0] - drag.current.from[0], p[1] - drag.current.from[1]));
                } else if (draft) setDraft(update(draft, at(e)));
            }}
            onPointerUp={finish}
            onPointerCancel={finish}
        >
            {marks.filter((m) => m.page === page).map((mark) => {
                const box = markBox(mark);
                const outline = { x: (box.x / 100) * size.width - 4, y: (box.y / 100) * size.height - 4, width: (box.w / 100) * size.width + 8, height: (box.h / 100) * size.height + 8 };
                if (mark.kind === "note") outline.width = outline.height = 28;
                return (
                    <g
                        key={mark.id}
                        data-mark={mark.kind}
                        tabIndex={tool === "select" ? 0 : -1}
                        role="button"
                        aria-label={`${mark.kind}. Arrow keys move it, Delete removes it.`}
                        className="touch-none outline-none"
                        style={{ pointerEvents: tool === "select" ? "auto" : "none", cursor: "move" }}
                        onFocus={() => onSelect(mark.id)}
                        onPointerDown={(e) => {
                            if (tool !== "select") return;
                            e.stopPropagation();
                            layer.current?.setPointerCapture(e.pointerId);
                            onSelect(mark.id);
                            drag.current = { mark, from: at(e) };
                        }}
                        onKeyDown={(e) => {
                            const step = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[e.key];
                            if (e.key === "Delete" || e.key === "Backspace") onRemove(mark.id);
                            else if (step) onChange(moveMark(mark, step[0], step[1]));
                            else return;
                            e.preventDefault();
                        }}
                    >
                        <rect {...outline} fill="transparent" stroke={selected === mark.id ? "#2563eb" : "none"} strokeWidth={1.2} strokeDasharray="4 3" />
                        <Shape mark={mark} size={size} />
                    </g>
                );
            })}
            {draft ? <Shape mark={draft} size={size} /> : null}
        </svg>
    );
}
