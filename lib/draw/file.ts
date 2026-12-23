import {
    ALIGNS, DEFAULT_STYLE, ELEMENT_TYPES, FILL_STYLES, FONTS, HEADS, newId, newSeed, ROUTES, STROKE_STYLES,
    type DrawElement, type Point,
} from "@/lib/draw/elements";
import { updateConnectors } from "@/lib/draw/geometry";

const KIND = "web-utils-drawing";
const MAX_ELEMENTS = 20_000;

export const serializeDrawing = (elements: readonly DrawElement[], indent?: number) =>
    JSON.stringify({ type: KIND, version: 1, elements }, null, indent);

const number = (value: unknown, fallback: number, min = -1e7, max = 1e7) =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => (allowed.includes(value as T) ? (value as T) : fallback);
const string = (value: unknown) => (typeof value === "string" && value ? value : undefined);
// Colours end up in exported SVG, so nothing but a plain colour gets through.
const colour = (value: unknown, word: string, fallback: string) =>
    value === word || (typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) ? (value as string) : fallback;

function readElement(raw: unknown): DrawElement | null {
    if (!raw || typeof raw !== "object") return null;
    const el = raw as Record<string, unknown>;
    if (!ELEMENT_TYPES.includes(el.type as DrawElement["type"])) return null;
    const type = el.type as DrawElement["type"];
    const points = Array.isArray(el.points)
        ? (el.points as unknown[]).map((p): Point => ({ x: number((p as Point | null)?.x, 0), y: number((p as Point | null)?.y, 0) }))
        : undefined;
    const linear = type === "arrow" || type === "line";
    if ((linear && (points?.length ?? 0) < 2) || (type === "pen" && !points?.length)) return null;
    const src = string(el.src);
    // Only pictures stored in the file itself: a link would call an outside server on opening.
    if (type === "image" && !/^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/.test(src ?? "")) return null;
    const d = DEFAULT_STYLE;
    return {
        id: string(el.id) ?? newId(),
        type,
        x: number(el.x, 0),
        y: number(el.y, 0),
        w: number(el.w, 100, 0),
        h: number(el.h, 100, 0),
        angle: linear ? 0 : number(el.angle, 0),
        seed: number(el.seed, newSeed(), 0, 2 ** 32),
        stroke: colour(el.stroke, "ink", d.stroke),
        fill: colour(el.fill, "none", d.fill),
        fillStyle: oneOf(el.fillStyle, FILL_STYLES, d.fillStyle),
        strokeWidth: number(el.strokeWidth, d.strokeWidth, 0.5, 100),
        strokeStyle: oneOf(el.strokeStyle, STROKE_STYLES, d.strokeStyle),
        roughness: number(el.roughness, d.roughness, 0, 5),
        rounded: el.rounded !== false,
        opacity: number(el.opacity, d.opacity, 0, 100),
        fontSize: number(el.fontSize, d.fontSize, 1, 2000),
        font: oneOf(el.font, FONTS, d.font),
        align: oneOf(el.align, ALIGNS, d.align),
        route: oneOf(el.route, ROUTES, d.route),
        startHead: oneOf(el.startHead, HEADS, d.startHead),
        endHead: oneOf(el.endHead, HEADS, type === "line" ? "none" : d.endHead),
        ...(points && type !== "text" && { points }),
        ...(string(el.text) && { text: string(el.text) }),
        ...(el.fixedWidth === true && { fixedWidth: true }),
        ...(el.locked === true && { locked: true }),
        ...(string(el.group) && { group: string(el.group) }),
        ...(type === "image" && { src }),
        ...(linear && { startId: string(el.startId), endId: string(el.endId) }),
        ...((el.axis === "h" || el.axis === "v") && { axis: el.axis }),
    };
}

/** Read a saved drawing. Damaged elements are left out; anything that is not a drawing throws. */
export function parseDrawing(json: string): DrawElement[] {
    let data: { type?: unknown; elements?: unknown } | null;
    try {
        data = JSON.parse(json);
    } catch {
        throw new Error("This file is not a drawing: it isn't valid JSON.");
    }
    if (data?.type !== KIND || !Array.isArray(data.elements)) throw new Error("This file is not a Web Utils drawing.");
    if (data.elements.length > MAX_ELEMENTS) throw new Error(`This drawing has more than ${MAX_ELEMENTS.toLocaleString("en")} elements.`);
    const seen = new Set<string>();
    const elements = data.elements.flatMap((raw) => {
        const el = readElement(raw);
        if (!el) return [];
        if (seen.has(el.id)) el.id = newId();
        seen.add(el.id);
        return [el];
    });
    if (data.elements.length && !elements.length) throw new Error("Nothing in this drawing could be read.");
    return updateConnectors(elements);
}
