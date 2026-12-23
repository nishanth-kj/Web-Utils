/** Changes to a whole drawing: layers, groups, copies and alignment. All return new arrays. */
import { newId, newSeed, type DrawElement } from "@/lib/draw/elements";
import { boundsOfElements, elementBounds, updateConnectors } from "@/lib/draw/geometry";

export const pick = (elements: readonly DrawElement[], ids: readonly string[]) => elements.filter((el) => ids.includes(el.id));

/** Add everything grouped with the given elements. */
export function withGroups(elements: readonly DrawElement[], ids: readonly string[]): string[] {
    const groups = new Set(pick(elements, ids).flatMap((el) => el.group ?? []));
    return elements.filter((el) => ids.includes(el.id) || (el.group && groups.has(el.group))).map((el) => el.id);
}

export type LayerMove = "front" | "forward" | "backward" | "back";

export function reorder(elements: readonly DrawElement[], ids: readonly string[], move: LayerMove): DrawElement[] {
    const chosen = pick(elements, ids);
    const rest = elements.filter((el) => !ids.includes(el.id));
    if (move === "front") return [...rest, ...chosen];
    if (move === "back") return [...chosen, ...rest];
    const next = [...elements];
    const order = move === "forward" ? next.map((_, i) => next.length - 1 - i) : next.map((_, i) => i);
    const step = move === "forward" ? 1 : -1;
    for (const i of order) {
        const neighbour = next[i + step];
        if (ids.includes(next[i].id) && neighbour && !ids.includes(neighbour.id)) [next[i], next[i + step]] = [neighbour, next[i]];
    }
    return next;
}

/** Puts one element in another's place in the stack; the ones between shift by one. */
export function moveToLayer(elements: readonly DrawElement[], id: string, targetId: string): DrawElement[] {
    const from = elements.findIndex((el) => el.id === id);
    const to = elements.findIndex((el) => el.id === targetId);
    const next = [...elements];
    if (from < 0 || to < 0 || from === to) return next;
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}

/** Copies with new ids. Arrows between copied shapes connect the copies; other ends come loose. */
export function copyElements(elements: readonly DrawElement[], dx: number, dy: number): DrawElement[] {
    const ids = new Map(elements.map((el) => [el.id, newId()]));
    const groups = new Map(elements.flatMap((el) => (el.group ? [[el.group, newId()] as const] : [])));
    return elements.map((el) => ({
        ...el,
        id: ids.get(el.id)!,
        seed: newSeed(),
        x: el.x + dx,
        y: el.y + dy,
        group: el.group && groups.get(el.group),
        startId: el.startId && ids.get(el.startId),
        endId: el.endId && ids.get(el.endId),
    }));
}

export type Alignment = "left" | "center" | "right" | "top" | "middle" | "bottom";

export function alignElements(elements: readonly DrawElement[], ids: readonly string[], to: Alignment): DrawElement[] {
    const all = boundsOfElements(pick(elements, ids));
    if (!all) return [...elements];
    const moved = elements.map((el) => {
        if (!ids.includes(el.id)) return el;
        const b = elementBounds(el);
        if (to === "left") return { ...el, x: el.x + all.x - b.x };
        if (to === "right") return { ...el, x: el.x + all.x + all.w - b.x - b.w };
        if (to === "center") return { ...el, x: el.x + all.x + all.w / 2 - b.x - b.w / 2 };
        if (to === "top") return { ...el, y: el.y + all.y - b.y };
        if (to === "bottom") return { ...el, y: el.y + all.y + all.h - b.y - b.h };
        return { ...el, y: el.y + all.y + all.h / 2 - b.y - b.h / 2 };
    });
    return updateConnectors(moved);
}

/** Equal gaps between three or more elements. */
export function distributeElements(elements: readonly DrawElement[], ids: readonly string[], axis: "x" | "y"): DrawElement[] {
    const size = axis === "x" ? "w" : "h";
    const items = pick(elements, ids).map((el) => ({ el, b: elementBounds(el) })).sort((a, b) => a.b[axis] - b.b[axis]);
    if (items.length < 3) return [...elements];
    const last = items[items.length - 1].b;
    const span = Math.max(...items.map(({ b }) => b[axis] + b[size])) - items[0].b[axis];
    const gap = (span - items.reduce((sum, { b }) => sum + b[size], 0)) / (items.length - 1);
    const shift = new Map<string, number>();
    let at = items[0].b[axis];
    for (const { el, b } of items) {
        shift.set(el.id, b === last ? 0 : at - b[axis]);
        at += b[size] + gap;
    }
    return updateConnectors(elements.map((el) => (shift.get(el.id) ? { ...el, [axis]: el[axis] + shift.get(el.id)! } : el)));
}
