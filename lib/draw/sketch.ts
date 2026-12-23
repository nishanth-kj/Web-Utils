/** Turns an element into SVG path data, used by both the canvas and the SVG export. */
import { isLinear, type ArrowHead, type DrawElement, type Point } from "@/lib/draw/elements";
import { boundsOf, distance, localOutline, rotate, routedPoints } from "@/lib/draw/geometry";

export interface Sketch {
    /** Closed area to fill, if the element has one. */
    fill?: string;
    /** Diagonal fill lines. */
    hachure?: string;
    stroke: string;
    /** Arrowheads drawn as filled shapes. */
    heads?: string;
}

/** Small repeatable random numbers from 0 to 1 (mulberry32). */
export function randomFrom(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const n = (value: number) => String(Math.round(value * 100) / 100);
const at = (p: Point) => `${n(p.x)} ${n(p.y)}`;
const polyline = (points: readonly Point[], close = false) =>
    points.map((p, i) => `${i ? "L" : "M"}${at(p)}`).join("") + (close ? "Z" : "");

/** A smooth path through the middle of each pair of points. */
function flowing(points: readonly Point[]): string {
    if (points.length < 3) return polyline(points.length === 1 ? [points[0], { x: points[0].x + 0.01, y: points[0].y }] : points);
    let d = `M${at(points[0])}`;
    for (let i = 1; i < points.length - 1; i++) {
        const next = i === points.length - 2 ? points[i + 1] : { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
        d += `Q${at(points[i])} ${at(next)}`;
    }
    return d;
}

/** One straight line as a hand would draw it: slightly off at the ends and bowed in the middle. */
function handLine(a: Point, b: Point, rough: number, random: () => number): string {
    const length = distance(a, b);
    const wobble = Math.min(length * 0.05, 2.2) * rough;
    const off = () => (random() - 0.5) * wobble;
    const jitter = (p: Point) => ({ x: p.x + off(), y: p.y + off() });
    const nx = length ? -(b.y - a.y) / length : 0;
    const ny = length ? (b.x - a.x) / length : 0;
    const bow = (random() - 0.5) * Math.min(length * 0.02, 3) * rough;
    const along = (t: number) => ({ x: a.x + (b.x - a.x) * t + nx * bow + off() / 2, y: a.y + (b.y - a.y) * t + ny * bow + off() / 2 });
    return `M${at(jitter(a))}C${at(along(0.35))} ${at(along(0.7))} ${at(jitter(b))}`;
}

function roundedCorners(w: number, h: number): { d: string; r: number } {
    const r = Math.min(Math.min(w, h) * 0.25, 24);
    return {
        r,
        d: `M${n(r)} 0H${n(w - r)}Q${n(w)} 0 ${n(w)} ${n(r)}V${n(h - r)}Q${n(w)} ${n(h)} ${n(w - r)} ${n(h)}H${n(r)}Q0 ${n(h)} 0 ${n(h - r)}V${n(r)}Q0 0 ${n(r)} 0Z`,
    };
}

const ellipsePath = (w: number, h: number) =>
    `M0 ${n(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 1 ${n(w)} ${n(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 1 0 ${n(h / 2)}Z`;

function handEllipse(w: number, h: number, rough: number, random: () => number): string {
    const start = random() * Math.PI * 2;
    const steps = 10;
    const wobble = Math.min(Math.min(w, h) * 0.04, 2.5) * rough;
    const points = Array.from({ length: steps + 2 }, (_, i) => {
        const t = start + (i / steps) * Math.PI * 2;
        const rx = w / 2 + (random() - 0.5) * wobble;
        const ry = h / 2 + (random() - 0.5) * wobble;
        return { x: w / 2 + Math.cos(t) * rx, y: h / 2 + Math.sin(t) * ry };
    });
    let d = `M${at(points[1])}`;
    for (let i = 1; i < points.length - 1; i++) {
        const [p0, p1, p2] = [points[i - 1], points[i], points[i + 1]];
        const p3 = points[i + 2] ?? points[3];
        d += `C${at({ x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 })} ${at({ x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 })} ${at(p2)}`;
    }
    return d;
}

/** Parallel diagonal lines clipped to a polygon. */
export function hachureLines(polygon: readonly Point[], gap: number, angle = -0.72): [Point, Point][] {
    const origin = { x: 0, y: 0 };
    const turned = polygon.map((p) => rotate(p, origin, -angle));
    const box = boundsOf(turned);
    const lines: [Point, Point][] = [];
    for (let y = box.y + gap / 2; y < box.y + box.h; y += gap) {
        const hits: number[] = [];
        turned.forEach((a, i) => {
            const b = turned[(i + 1) % turned.length];
            if (a.y > y !== b.y > y) hits.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
        });
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) {
            lines.push([rotate({ x: hits[i], y }, origin, angle), rotate({ x: hits[i + 1], y }, origin, angle)]);
        }
    }
    return lines;
}

function headPath(kind: ArrowHead, tip: Point, from: Point, size: number): { stroke?: string; fill?: string } {
    const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
    const wing = (spread: number) => ({ x: tip.x - size * Math.cos(angle + spread), y: tip.y - size * Math.sin(angle + spread) });
    if (kind === "arrow") return { stroke: `M${at(wing(0.45))}L${at(tip)}L${at(wing(-0.45))}` };
    if (kind === "triangle") return { fill: `M${at(wing(0.42))}L${at(tip)}L${at(wing(-0.42))}Z` };
    if (kind === "dot") {
        const r = size / 3;
        return { fill: `M${n(tip.x - r)} ${n(tip.y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z` };
    }
    return {};
}

/** A point some way back along the line, so a head follows the line's direction even on tight curves. */
function behind(points: readonly Point[], reach: number): Point {
    const tip = points[points.length - 1];
    for (let i = points.length - 2; i >= 0; i--) if (distance(points[i], tip) >= reach) return points[i];
    return points[0];
}

export function sketch(el: DrawElement): Sketch {
    const random = randomFrom(el.seed);
    const { w, h, roughness: rough } = el;
    // Two passes look hand-drawn, but would fill the gaps of a dashed line.
    const passes = rough > 0 && el.strokeStyle === "solid" ? 2 : 1;
    const twice = (draw: () => string) => Array.from({ length: passes }, draw).join("");

    if (el.type === "text" || el.type === "image") return { stroke: "" };
    if (el.type === "pen") return { stroke: flowing(el.points ?? []) };

    if (isLinear(el)) {
        const points = routedPoints(el);
        if (points.length < 2) return { stroke: "" };
        let stroke: string;
        if (el.route === "curved" && points.length > 2) {
            stroke = flowing(points);
        } else if (rough > 0) {
            stroke = twice(() => points.slice(1).map((p, i) => handLine(points[i], p, rough, random)).join(""));
        } else {
            stroke = polyline(points);
        }
        const length = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
        const size = Math.min(10 + el.strokeWidth * 3, length / 2);
        const heads = [
            headPath(el.endHead, points[points.length - 1], behind(points, size), size),
            headPath(el.startHead, points[0], behind([...points].reverse(), size), size),
        ];
        return {
            stroke: stroke + heads.map((head) => head.stroke ?? "").join(""),
            heads: heads.map((head) => head.fill ?? "").join("") || undefined,
        };
    }

    const corners = localOutline(el);
    const round = el.type === "rectangle" && el.rounded ? roundedCorners(w, h) : null;
    const clean = round ? round.d : el.type === "ellipse" ? ellipsePath(w, h) : polyline(corners, true);
    let stroke = clean;
    if (rough > 0) {
        stroke = twice(() => {
            if (el.type === "ellipse") return handEllipse(w, h, rough, random);
            if (!round) return corners.map((p, i) => handLine(p, corners[(i + 1) % corners.length], rough, random)).join("");
            const { r } = round;
            const line = (x1: number, y1: number, x2: number, y2: number) => handLine({ x: x1, y: y1 }, { x: x2, y: y2 }, rough, random);
            return (
                line(r, 0, w - r, 0) + `M${n(w - r)} 0Q${n(w)} 0 ${n(w)} ${n(r)}` +
                line(w, r, w, h - r) + `M${n(w)} ${n(h - r)}Q${n(w)} ${n(h)} ${n(w - r)} ${n(h)}` +
                line(w - r, h, r, h) + `M${n(r)} ${n(h)}Q0 ${n(h)} 0 ${n(h - r)}` +
                line(0, h - r, 0, r) + `M0 ${n(r)}Q0 0 ${n(r)} 0`
            );
        });
    }
    if (el.fill === "none") return { stroke };
    if (el.fillStyle === "solid") return { stroke, fill: clean };
    const lines = hachureLines(corners, 6 + el.strokeWidth * 2);
    return { stroke, hachure: lines.map(([a, b]) => (rough > 0 ? handLine(a, b, rough, random) : polyline([a, b]))).join("") };
}
