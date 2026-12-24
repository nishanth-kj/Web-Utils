"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { GRID, type DrawEditor, type Modifiers } from "@/lib/draw/editor";
import { isShape, type Point } from "@/lib/draw/elements";
import { elementBounds, outline } from "@/lib/draw/geometry";
import { renderElement, textColour, type FontFamilies, type Theme } from "@/lib/draw/render";
import { labelWidth, LINE_HEIGHT, textLines, type Measure } from "@/lib/draw/text";
import { useDrawState } from "./use-draw-state";
import { useText } from "@/components/layout/page-text";

const ACCENT = "#4c6ef5";

interface DrawCanvasProps {
    editor: DrawEditor;
    theme: Theme;
    fonts: FontFamilies;
    measure: Measure;
    /** Filled with the pointer's last position, so pasting lands there. */
    pointerRef: { current: Point | null };
    /** Space bar held: drag to move around. */
    spaceHeldRef: { current: boolean };
}

export function DrawCanvas({ editor, theme, fonts, measure, pointerRef, spaceHeldRef }: DrawCanvasProps) {
    const tx = useText();
    const boxRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const images = useRef(new Map<string, HTMLImageElement>());
    const touches = useRef(new Map<number, Point>());
    const pinch = useRef<{ distance: number; middle: Point } | null>(null);
    const frame = useRef(0);
    const [picturesLoaded, setPicturesLoaded] = useState(0);

    const paint = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const ratio = window.devicePixelRatio || 1;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
            canvas.width = Math.round(w * ratio);
            canvas.height = Math.round(h * ratio);
        }
        const { elements, view, editing, erasing, marquee, lasso, guides, grid, bindTo, selected } = editor.getState();
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);

        {
            // Faint dots as paper; darker when things snap to them.
            const step = GRID * view.zoom * (view.zoom < 0.5 ? 5 : 1);
            if (theme === "dark") ctx.fillStyle = grid ? "#4a4a54" : "#26262b";
            else ctx.fillStyle = grid ? "#b8b8c4" : "#e6e6ec";
            for (let x = ((view.x % step) + step) % step; x < w; x += step) {
                for (let y = ((view.y % step) + step) % step; y < h; y += step) ctx.fillRect(x - 1, y - 1, 2, 2);
            }
        }

        const image = (src: string) => {
            let picture = images.current.get(src);
            if (!picture) {
                picture = new Image();
                picture.onload = () => setPicturesLoaded((count) => count + 1);
                picture.src = src;
                images.current.set(src, picture);
            }
            return picture.complete && picture.naturalWidth ? picture : null;
        };

        ctx.save();
        ctx.translate(view.x, view.y);
        ctx.scale(view.zoom, view.zoom);
        const from = editor.toWorld({ x: 0, y: 0 });
        const to = editor.toWorld({ x: w, y: h });
        for (const el of elements) {
            const b = elementBounds(el);
            const pad = 30 + el.strokeWidth * 4;
            if (b.x - pad > to.x || b.y - pad > to.y || b.x + b.w + pad < from.x || b.y + b.h + pad < from.y) continue;
            renderElement(ctx, el, { theme, fonts, measure, image, editing, faded: erasing });
        }
        ctx.restore();

        // Everything below is drawn in screen pixels, so it looks the same at any zoom.
        const trace = (points: readonly Point[], close = true) => {
            ctx.beginPath();
            points.forEach((p, i) => {
                const s = editor.toScreen(p);
                if (i) ctx.lineTo(s.x, s.y);
                else ctx.moveTo(s.x, s.y);
            });
            if (close) ctx.closePath();
        };
        ctx.lineJoin = "round";
        ctx.strokeStyle = ACCENT;
        const target = bindTo && elements.find((el) => el.id === bindTo);
        if (target) {
            ctx.lineWidth = 5;
            ctx.globalAlpha = 0.45;
            trace(outline(target));
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        ctx.lineWidth = 1;
        if (selected.length > 1) {
            ctx.globalAlpha = 0.6;
            for (const el of editor.selection()) {
                const b = elementBounds(el);
                trace([b, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }]);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
        const outer = editing ? null : editor.frame();
        if (outer) {
            ctx.lineWidth = 1.5;
            if (editor.selection().some((el) => el.locked)) ctx.setLineDash([4, 4]);
            trace(outer);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        if (!editor.dragging) {
            for (const spot of editor.handles()) {
                const s = editor.toScreen(spot.at);
                ctx.fillStyle = spot.kind === "middle" ? ACCENT : theme === "dark" ? "#1b1b1f" : "#ffffff";
                ctx.globalAlpha = spot.kind === "middle" ? 0.45 : 1;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                if (spot.kind === "corner") ctx.roundRect(s.x - 5, s.y - 5, 10, 10, 3);
                else ctx.arc(s.x, s.y, spot.kind === "middle" ? 4.5 : 5.5, 0, Math.PI * 2);
                ctx.fill();
                if (spot.kind !== "middle") ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
        ctx.lineWidth = 1;
        if (marquee) {
            const a = editor.toScreen(marquee);
            ctx.fillStyle = `${ACCENT}1f`;
            ctx.fillRect(a.x, a.y, marquee.w * view.zoom, marquee.h * view.zoom);
            ctx.strokeRect(a.x, a.y, marquee.w * view.zoom, marquee.h * view.zoom);
        }
        if (lasso && lasso.length > 1) {
            trace(lasso);
            ctx.fillStyle = `${ACCENT}1f`;
            ctx.fill();
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.strokeStyle = "#f03e3e";
        ctx.lineWidth = 1;
        for (const g of guides) {
            trace(g.axis === "x" ? [{ x: g.at, y: g.from }, { x: g.at, y: g.to }] : [{ x: g.from, y: g.at }, { x: g.to, y: g.at }], false);
            ctx.stroke();
        }
    }, [editor, theme, fonts, measure]);

    useEffect(paint, [paint, picturesLoaded]);

    useLayoutEffect(() => {
        const later = () => {
            cancelAnimationFrame(frame.current);
            frame.current = requestAnimationFrame(paint);
        };
        const stop = editor.subscribe(later);
        const box = boxRef.current!;
        const resized = () => {
            editor.setSize(box.clientWidth, box.clientHeight);
            // At once, not on the next frame: changing the size empties the canvas.
            paint();
        };
        resized();
        const observer = new ResizeObserver(resized);
        observer.observe(box);
        // The handwriting font is only downloaded once something asks for it.
        void Promise.all(Object.values(fonts).map((family) => document.fonts.load(`20px ${family}`))).then(later, later);
        return () => {
            stop();
            observer.disconnect();
            cancelAnimationFrame(frame.current);
        };
    }, [editor, paint, fonts]);

    const at = useCallback((e: { clientX: number; clientY: number }): Point => {
        const r = canvasRef.current!.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }, []);

    useEffect(() => {
        const box = boxRef.current!;
        // Added by hand because React's wheel listener may not stop the page from scrolling.
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 16 : 1;
            if (e.ctrlKey || e.metaKey) editor.zoomBy(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * unit)) * 0.008), at(e));
            else if (e.shiftKey && !e.deltaX) editor.panBy(-e.deltaY * unit, 0);
            else editor.panBy(-e.deltaX * unit, -e.deltaY * unit);
        };
        box.addEventListener("wheel", onWheel, { passive: false });
        return () => box.removeEventListener("wheel", onWheel);
    }, [editor, at]);

    const modifiers = (e: ReactPointerEvent): Modifiers => ({
        shift: e.shiftKey,
        alt: e.altKey,
        ctrl: e.ctrlKey || e.metaKey,
        touch: e.pointerType === "touch",
        pan: spaceHeldRef.current || e.button === 1 || (e.buttons & 4) !== 0,
    });

    const showCursor = (p: Point) => {
        if (canvasRef.current) canvasRef.current.style.cursor = spaceHeldRef.current ? "grab" : editor.cursorAt(p);
    };

    const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
        if (e.button === 2) return;
        // Leaves the text box, which saves what was typed.
        (document.activeElement as HTMLElement | null)?.blur?.();
        const p = at(e);
        e.currentTarget.setPointerCapture(e.pointerId);
        if (e.pointerType === "touch") {
            touches.current.set(e.pointerId, p);
            if (touches.current.size === 2) {
                // A second finger means zooming, not drawing.
                editor.cancel();
                const [a, b] = [...touches.current.values()];
                pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
                return;
            }
            if (touches.current.size > 2) return;
        }
        editor.pointerDown(p, modifiers(e));
        showCursor(p);
    };

    const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
        const p = at(e);
        pointerRef.current = p;
        if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, p);
        if (pinch.current) {
            if (touches.current.size < 2) return;
            const [a, b] = [...touches.current.values()];
            const distance = Math.hypot(a.x - b.x, a.y - b.y);
            const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            editor.panBy(middle.x - pinch.current.middle.x, middle.y - pinch.current.middle.y);
            editor.zoomBy(distance / Math.max(1, pinch.current.distance), middle);
            pinch.current = { distance, middle };
            return;
        }
        const mods = modifiers(e);
        const tool = editor.getState().tool;
        // Browsers bundle fast movement into one event; the pen needs every point.
        const events = tool === "pen" && editor.busy ? (e.nativeEvent.getCoalescedEvents?.() ?? []) : [];
        if (events.length > 1) for (const event of events) editor.pointerMove(at(event), mods);
        else editor.pointerMove(p, mods);
        showCursor(p);
    };

    const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
        touches.current.delete(e.pointerId);
        if (pinch.current) {
            if (!touches.current.size) pinch.current = null;
            return;
        }
        const p = at(e);
        if (e.type === "pointercancel") editor.cancel();
        else editor.pointerUp(p, modifiers(e));
        showCursor(p);
    };

    return (
        <div ref={boxRef} className="absolute inset-0 overflow-hidden">
            <canvas
                ref={canvasRef}
                aria-label={tx("Drawing canvas")}
                role="img"
                className="absolute inset-0 size-full touch-none select-none"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerLeave={() => (pointerRef.current = null)}
                onDoubleClick={(e) => editor.doubleClick(at(e))}
                // Middle-click would start the browser's own scrolling.
                onMouseDown={(e) => e.button === 1 && e.preventDefault()}
            />
            <TextBox editor={editor} theme={theme} fonts={fonts} measure={measure} />
        </div>
    );
}

/** The text box shown over the canvas while typing, placed exactly where the text will be drawn. */
function TextBox({ editor, theme, fonts, measure }: Pick<DrawCanvasProps, "editor" | "theme" | "fonts" | "measure">) {
    const tx = useText();
    const { editing, elements, view } = useDrawState(editor);
    const ref = useRef<HTMLTextAreaElement>(null);
    const el = editing ? elements.find((other) => other.id === editing) : undefined;

    useLayoutEffect(() => {
        if (!editing) return;
        ref.current?.focus({ preventScroll: true });
        ref.current?.select();
    }, [editing]);

    if (!el) return null;
    const shape = isShape(el);
    const width = shape ? labelWidth(el) : el.w;
    const lines = Math.max(1, textLines(el, measure).length);
    const height = lines * el.fontSize * LINE_HEIGHT;
    // Room for the caret at the end of a line.
    const slack = shape || el.fixedWidth ? 0 : el.fontSize;
    const shift = el.align === "left" ? 0 : el.align === "center" ? slack / 2 : slack;
    return (
        <div
            className="pointer-events-none absolute left-0 top-0"
            style={{
                width: el.w,
                height: el.h,
                transformOrigin: "0 0",
                transform: `translate(${el.x * view.zoom + view.x}px, ${el.y * view.zoom + view.y}px) scale(${view.zoom}) translate(${el.w / 2}px, ${el.h / 2}px) rotate(${el.angle}rad) translate(${-el.w / 2}px, ${-el.h / 2}px)`,
            }}
        >
            <textarea
                key={el.id}
                ref={ref}
                aria-label={tx("Text")}
                defaultValue={el.text ?? ""}
                spellCheck={false}
                onChange={(e) => editor.typeText(e.target.value)}
                onBlur={editor.finishText}
                onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
                        e.preventDefault();
                        e.currentTarget.blur();
                    }
                }}
                className="pointer-events-auto absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"
                style={{
                    left: (el.w - width) / 2 - shift,
                    top: shape ? (el.h - height) / 2 : 0,
                    width: width + slack,
                    height,
                    color: textColour(el, theme),
                    caretColor: textColour(el, theme),
                    font: `${el.fontSize}px/${LINE_HEIGHT} ${fonts[el.font]}`,
                    textAlign: el.align,
                    whiteSpace: shape || el.fixedWidth ? "pre-wrap" : "pre",
                    overflowWrap: "break-word",
                }}
            />
        </div>
    );
}
