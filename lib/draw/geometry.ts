import { isBindable, isLinear, type Box, type DrawElement, type Point } from "@/lib/draw/elements";

export const rotate = (p: Point, c: Point, angle: number): Point => {
    if (!angle) return p;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return { x: c.x + (p.x - c.x) * cos - (p.y - c.y) * sin, y: c.y + (p.x - c.x) * sin + (p.y - c.y) * cos };
};
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const center = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export const insideBox = (p: Point, b: Box, pad = 0) =>
    p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
export const boxFrom = (a: Point, b: Point): Box => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
});

export function boundsOf(points: readonly Point[]): Box {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const p of points) {
        x1 = Math.min(x1, p.x);
        y1 = Math.min(y1, p.y);
        x2 = Math.max(x2, p.x);
        y2 = Math.max(y2, p.y);
    }
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export function segmentDistance(p: Point, a: Point, b: Point): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    const t = length2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2)) : 0;
    return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}

export function insidePolygon(p: Point, polygon: readonly Point[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i];
        const b = polygon[j];
        if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
}

/** A smooth curve through every point (Catmull-Rom), as a polyline. */
export function smooth(points: readonly Point[], steps = 12): Point[] {
    if (points.length < 3) return [...points];
    const out: Point[] = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i - 1] ?? points[i];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2] ?? p2;
        for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const at = (a: number, b: number, c: number, d: number) =>
                0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
            out.push({ x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y) });
        }
    }
    return out;
}

/** The line an arrow or line really follows, relative to x, y. */
export function routedPoints(el: DrawElement): Point[] {
    const points = el.points ?? [];
    if (el.route === "curved") return smooth(points);
    if (el.route !== "elbow" || points.length < 2) return points;
    const a = points[0];
    const b = points[points.length - 1];
    if (Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1) return [a, b];
    const axis = el.axis ?? (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? "h" : "v");
    if (axis === "h") {
        const x = (a.x + b.x) / 2;
        return [a, { x, y: a.y }, { x, y: b.y }, b];
    }
    const y = (a.y + b.y) / 2;
    return [a, { x: a.x, y }, { x: b.x, y }, b];
}

/** The element's edge, relative to x, y and before rotation. */
export function localOutline(el: DrawElement): Point[] {
    const { w, h } = el;
    if (isLinear(el)) return routedPoints(el);
    if (el.type === "pen") return el.points ?? [];
    if (el.type === "diamond") return [{ x: w / 2, y: 0 }, { x: w, y: h / 2 }, { x: w / 2, y: h }, { x: 0, y: h / 2 }];
    if (el.type === "ellipse") {
        return Array.from({ length: 36 }, (_, i) => {
            const t = (i / 36) * Math.PI * 2;
            return { x: w / 2 + (Math.cos(t) * w) / 2, y: h / 2 + (Math.sin(t) * h) / 2 };
        });
    }
    return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
}

/** The element's edge where it appears on the canvas. */
export function outline(el: DrawElement): Point[] {
    const c = center(el);
    return localOutline(el).map((p) => rotate({ x: el.x + p.x, y: el.y + p.y }, c, el.angle));
}

export const elementBounds = (el: DrawElement): Box => {
    const points = outline(el);
    return points.length ? boundsOf(points) : { x: el.x, y: el.y, w: el.w, h: el.h };
};

export function boundsOfElements(elements: readonly DrawElement[]): Box | null {
    if (!elements.length) return null;
    return boundsOf(
        elements.flatMap((el) => {
            const b = elementBounds(el);
            return [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }];
        }),
    );
}

function nearOutline(el: DrawElement, p: Point, tolerance: number): boolean {
    const points = outline(el);
    const reach = tolerance + el.strokeWidth / 2;
    if (points.length === 1) return distance(p, points[0]) <= reach;
    const closed = !isLinear(el) && el.type !== "pen";
    for (let i = closed ? 0 : 1; i < points.length; i++) {
        if (segmentDistance(p, points[(i || points.length) - 1], points[i]) <= reach) return true;
    }
    return false;
}

export function contains(el: DrawElement, p: Point, pad = 0): boolean {
    if (isLinear(el) || el.type === "pen") return false;
    if (insidePolygon(p, outline(el))) return true;
    return pad > 0 && nearOutline(el, p, pad);
}

/**
 * The element under the pointer. The topmost one whose ink is there wins; an empty shape can
 * also be grabbed anywhere inside, but never covers something smaller drawn within it.
 */
export function hitElement(elements: readonly DrawElement[], p: Point, tolerance: number, withLocked = false): DrawElement | null {
    let hollow: DrawElement | null = null;
    for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i];
        if (el.locked && !withLocked) continue;
        if (nearOutline(el, p, tolerance)) return el;
        if (!contains(el, p)) continue;
        if (el.fill !== "none" || el.type === "text" || el.type === "image") return hollow && hollow.w * hollow.h < el.w * el.h ? hollow : el;
        if (!hollow || el.w * el.h < hollow.w * hollow.h) hollow = el;
    }
    return hollow;
}

/** Fully inside a selection rectangle. */
export const insideMarquee = (el: DrawElement, box: Box) => {
    const b = elementBounds(el);
    return b.x >= box.x && b.y >= box.y && b.x + b.w <= box.x + box.w && b.y + b.h <= box.y + box.h;
};

/** Caught by a freehand loop: most of its edge lies inside. */
export function insideLasso(el: DrawElement, loop: readonly Point[]): boolean {
    if (loop.length < 3) return false;
    const points = outline(el);
    return points.filter((p) => insidePolygon(p, loop)).length > points.length / 2;
}

/** Replace a line's points, given where they are on the canvas. */
export function withPoints(el: DrawElement, points: readonly Point[]): DrawElement {
    const b = boundsOf(points);
    return { ...el, x: b.x, y: b.y, w: b.w, h: b.h, angle: 0, points: points.map((p) => ({ x: p.x - b.x, y: p.y - b.y })) };
}

export const worldPoints = (el: DrawElement): Point[] => (el.points ?? []).map((p) => ({ x: el.x + p.x, y: el.y + p.y }));

/** Fewer points for the same freehand stroke (Ramer-Douglas-Peucker). */
export function simplify(points: readonly Point[], tolerance: number): Point[] {
    if (points.length < 3) return [...points];
    const keep = new Set([0, points.length - 1]);
    const stack: [number, number][] = [[0, points.length - 1]];
    while (stack.length) {
        const [from, to] = stack.pop()!;
        let far = 0;
        let index = -1;
        for (let i = from + 1; i < to; i++) {
            const d = segmentDistance(points[i], points[from], points[to]);
            if (d > far) [far, index] = [d, i];
        }
        if (far > tolerance) {
            keep.add(index);
            stack.push([from, index], [index, to]);
        }
    }
    return points.filter((_, i) => keep.has(i));
}

/* ---------- resizing ---------- */

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
export const CORNERS: readonly Handle[] = ["nw", "ne", "se", "sw"];
export const EDGES: readonly Handle[] = ["n", "e", "s", "w"];

const sideX = (h: Handle) => (h.includes("e") ? 1 : h.includes("w") ? -1 : 0);
const sideY = (h: Handle) => (h.includes("s") ? 1 : h.includes("n") ? -1 : 0);

/** Where a handle sits on a box, before rotation. */
export const handlePoint = (b: Box, handle: Handle, pad = 0): Point => ({
    x: b.x + (b.w * (sideX(handle) + 1)) / 2 + pad * sideX(handle),
    y: b.y + (b.h * (sideY(handle) + 1)) / 2 + pad * sideY(handle),
});

export interface ResizeOptions {
    keepRatio?: boolean;
    fromCenter?: boolean;
}

const MIN_SIZE = 4;

/**
 * Drag one handle of an element to `pointer`. The opposite corner stays where it is, also when
 * the element is rotated, and dragging past it flips the drawing.
 */
export function resizeElement(el: DrawElement, handle: Handle, pointer: Point, { keepRatio, fromCenter }: ResizeOptions = {}): DrawElement {
    const c = center(el);
    const p = rotate(pointer, c, -el.angle);
    const sx = sideX(handle);
    const sy = sideY(handle);
    const reach = fromCenter ? 2 : 1;
    const anchor = fromCenter ? c : { x: el.x + (el.w * (1 - sx)) / 2, y: el.y + (el.h * (1 - sy)) / 2 };
    let w = sx ? (p.x - anchor.x) * sx * reach : el.w;
    let h = sy ? (p.y - anchor.y) * sy * reach : el.h;
    if (keepRatio && el.w > 0 && el.h > 0) {
        const scale = sx && sy ? Math.max(Math.abs(w) / el.w, Math.abs(h) / el.h) : sx ? Math.abs(w) / el.w : Math.abs(h) / el.h;
        w = el.w * scale * (w < 0 ? -1 : 1);
        h = el.h * scale * (h < 0 ? -1 : 1);
    }
    const width = Math.max(MIN_SIZE, Math.abs(w));
    const height = Math.max(MIN_SIZE, Math.abs(h));
    const flipX = w < 0;
    const flipY = h < 0;
    const local = {
        x: fromCenter || !sx ? c.x : anchor.x + (sx * (flipX ? -1 : 1) * width) / 2,
        y: fromCenter || !sy ? c.y : anchor.y + (sy * (flipY ? -1 : 1) * height) / 2,
    };
    const middle = rotate(local, c, el.angle);
    const kx = el.w ? width / el.w : 1;
    const ky = el.h ? height / el.h : 1;
    return {
        ...el,
        x: middle.x - width / 2,
        y: middle.y - height / 2,
        w: width,
        h: height,
        ...(el.points && {
            points: el.points.map((q) => ({ x: (flipX ? el.w - q.x : q.x) * kx, y: (flipY ? el.h - q.y : q.y) * ky })),
        }),
    };
}

/** Scale several elements together from the corner opposite `handle`. Never flips. */
export function scaleElements(elements: readonly DrawElement[], bounds: Box, handle: Handle, pointer: Point): DrawElement[] {
    const anchor = handlePoint(bounds, handle, 0);
    const opposite = { x: 2 * (bounds.x + bounds.w / 2) - anchor.x, y: 2 * (bounds.y + bounds.h / 2) - anchor.y };
    const dx = anchor.x - opposite.x;
    const dy = anchor.y - opposite.y;
    // How far the pointer went along the diagonal.
    const k = Math.max(0.05, ((pointer.x - opposite.x) * dx + (pointer.y - opposite.y) * dy) / (dx * dx + dy * dy || 1));
    return elements.map((el) => ({
        ...el,
        x: opposite.x + (el.x - opposite.x) * k,
        y: opposite.y + (el.y - opposite.y) * k,
        w: el.w * k,
        h: el.h * k,
        fontSize: el.fontSize * k,
        ...(el.points && { points: el.points.map((q) => ({ x: q.x * k, y: q.y * k })) }),
    }));
}

export function rotateElements(elements: readonly DrawElement[], about: Point, by: number): DrawElement[] {
    return elements.map((el) => {
        if (isLinear(el)) return withPoints(el, worldPoints(el).map((p) => rotate(p, about, by)));
        const c = rotate(center(el), about, by);
        const angle = Math.atan2(Math.sin(el.angle + by), Math.cos(el.angle + by));
        return { ...el, x: c.x - el.w / 2, y: c.y - el.h / 2, angle };
    });
}

/* ---------- connectors ---------- */

const GAP = 6;

/** Where a line from the shape's centre towards `target` leaves the shape. */
export function edgePoint(el: DrawElement, target: Point, gap = GAP): Point {
    const c = center(el);
    const t = rotate(target, c, -el.angle);
    const dx = t.x - c.x;
    const dy = t.y - c.y;
    const length = Math.hypot(dx, dy);
    if (!length) return c;
    const hw = Math.max(el.w / 2, 1);
    const hh = Math.max(el.h / 2, 1);
    const k =
        el.type === "ellipse"
            ? 1 / Math.hypot(dx / hw, dy / hh)
            : el.type === "diamond"
              ? 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh)
              : Math.min(hw / (Math.abs(dx) || 1e-9), hh / (Math.abs(dy) || 1e-9));
    const reach = k + gap / length;
    return rotate({ x: c.x + dx * reach, y: c.y + dy * reach }, c, el.angle);
}

/** Keep attached arrow ends on their shapes. Run after anything moves, resizes or goes away. */
export function updateConnectors(elements: readonly DrawElement[]): DrawElement[] {
    const byId = new Map(elements.map((el) => [el.id, el]));
    return elements.map((el) => {
        if (!isLinear(el) || (!el.startId && !el.endId)) return el;
        const target = (id?: string) => {
            const found = id ? byId.get(id) : undefined;
            return found && isBindable(found) ? found : undefined;
        };
        const start = target(el.startId);
        const end = target(el.endId);
        const points = worldPoints(el);
        const last = points.length - 1;
        let axis = el.axis;
        if (el.route === "elbow") {
            const a = start ? elementBounds(start) : { ...points[0], w: 0, h: 0 };
            const b = end ? elementBounds(end) : { ...points[last], w: 0, h: 0 };
            const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
            const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
            axis = gapX >= gapY ? "h" : "v";
            const side = (box: Box, towards: Box): Point =>
                axis === "h"
                    ? { x: center(towards).x >= center(box).x ? box.x + box.w + GAP : box.x - GAP, y: center(box).y }
                    : { x: center(box).x, y: center(towards).y >= center(box).y ? box.y + box.h + GAP : box.y - GAP };
            if (start) points[0] = side(a, b);
            if (end) points[last] = side(b, a);
        } else {
            const straight = points.length === 2;
            const aimStart = straight && end ? center(end) : points[1];
            const aimEnd = straight && start ? center(start) : points[last - 1];
            if (start) points[0] = edgePoint(start, aimStart);
            if (end) points[last] = edgePoint(end, aimEnd);
        }
        const next = { ...withPoints(el, points), startId: start?.id, endId: end?.id, axis };
        const same =
            next.x === el.x && next.y === el.y && next.w === el.w && next.h === el.h && next.axis === el.axis &&
            next.startId === el.startId && next.endId === el.endId &&
            next.points!.every((p, i) => p.x === el.points![i].x && p.y === el.points![i].y);
        return same ? el : next;
    });
}

/* ---------- alignment guides ---------- */

export interface Guide {
    axis: "x" | "y";
    at: number;
    from: number;
    to: number;
}

/** Nudge a moving box so its edges or centre line up with nearby elements. */
export function snapBox(box: Box, others: readonly Box[], reach: number): { dx: number; dy: number; guides: Guide[] } {
    const guides: Guide[] = [];
    const along = (axis: "x" | "y") => {
        const size = axis === "x" ? "w" : "h";
        const cross = axis === "x" ? "y" : "x";
        const crossSize = axis === "x" ? "h" : "w";
        const stops = (b: Box) => [b[axis], b[axis] + b[size] / 2, b[axis] + b[size]];
        let best = reach;
        let shift = 0;
        let guide: Guide | null = null;
        for (const other of others) {
            for (const stop of stops(other)) {
                for (const mine of stops(box)) {
                    const gap = stop - mine;
                    if (Math.abs(gap) >= best) continue;
                    best = Math.abs(gap);
                    shift = gap;
                    guide = {
                        axis,
                        at: stop,
                        from: Math.min(box[cross], other[cross]),
                        to: Math.max(box[cross] + box[crossSize], other[cross] + other[crossSize]),
                    };
                }
            }
        }
        if (guide) guides.push(guide);
        return shift;
    };
    return { dx: along("x"), dy: along("y"), guides };
}
