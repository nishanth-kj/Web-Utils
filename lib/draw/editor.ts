/** The /draw editor without its screen: tools, selection, gestures and history. The page feeds it pointer events. */
import {
    DEFAULT_STYLE, isBindable, isLinear, isShape, newId, newSeed,
    type Box, type DrawElement, type DrawStyle, type ElementType, type Point,
} from "@/lib/draw/elements";
import {
    boundsOfElements, boxFrom, center, contains, CORNERS, distance, EDGES, elementBounds, handlePoint, hitElement, insideBox, insideLasso,
    insideMarquee, resizeElement, rotate, rotateElements, scaleElements, segmentDistance, simplify, snapBox, updateConnectors, withPoints,
    worldPoints, type Guide, type Handle,
} from "@/lib/draw/geometry";
import { alignElements, copyElements, distributeElements, pick, moveToLayer, reorder, withGroups, type Alignment, type LayerMove } from "@/lib/draw/scene";
import { fitText, LINE_HEIGHT, type Measure } from "@/lib/draw/text";

export type Tool = "select" | "lasso" | "hand" | "rectangle" | "diamond" | "ellipse" | "arrow" | "line" | "pen" | "text" | "eraser";

export interface View {
    /** Screen position of the world's 0, 0. */
    x: number;
    y: number;
    zoom: number;
}

export interface DrawState {
    elements: DrawElement[];
    selected: string[];
    tool: Tool;
    /** Stay on the drawing tool after each shape. */
    keepTool: boolean;
    /** Style for the next element. */
    style: DrawStyle;
    view: View;
    editing: string | null;
    marquee: Box | null;
    lasso: Point[] | null;
    guides: Guide[];
    erasing: ReadonlySet<string>;
    /** The shape an arrow end will stick to if let go now. */
    bindTo: string | null;
    grid: boolean;
    canUndo: boolean;
    canRedo: boolean;
}

export interface Modifiers {
    shift?: boolean;
    alt?: boolean;
    ctrl?: boolean;
    /** Drag the canvas whatever the tool: space bar or middle button. */
    pan?: boolean;
    touch?: boolean;
}

export interface HandleSpot {
    kind: "corner" | "rotate" | "point" | "middle";
    at: Point;
    handle?: Handle;
    index?: number;
}

type Grab =
    | { kind: "corner"; handle: Handle }
    | { kind: "edge"; handle: Handle }
    | { kind: "rotate" }
    | { kind: "point"; index: number }
    | { kind: "middle"; index: number };

type Gesture = { before: DrawElement[]; selectedBefore: string[]; start: Point; startScreen: Point; moved: boolean } & (
    | { kind: "pan"; last: Point }
    | { kind: "move"; base: DrawElement[]; ids: string[]; bounds: Box; clicked: string | null }
    | { kind: "resize"; origin: DrawElement; handle: Handle; offset: Point }
    | { kind: "scale"; ids: string[]; bounds: Box; handle: Handle; offset: Point }
    | { kind: "rotate"; ids: string[]; about: Point; from: number }
    | { kind: "point"; origin: DrawElement; index: number }
    | { kind: "marquee"; base: string[] }
    | { kind: "lasso"; base: string[]; points: Point[] }
    | { kind: "erase"; last: Point }
    | { kind: "pen"; element: DrawElement; points: Point[] }
    | { kind: "shape"; element: DrawElement }
    | { kind: "line"; element: DrawElement; placing: boolean }
    | { kind: "text" }
);

export const GRID = 20;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;
const HANDLE_PAD = 6;
const ROTATE_REACH = 26;
const HISTORY = 200;
const SHAPE_SIZE = { w: 160, h: 100 };

const without = <T,>(items: readonly T[], item: T) => items.filter((other) => other !== item);

export class DrawEditor {
    private state: DrawState;
    private listeners = new Set<() => void>();
    private gesture: Gesture | null = null;
    private past: DrawElement[][] = [];
    private future: DrawElement[][] = [];
    private saved: DrawElement[];
    private lastKey = "";
    private lastCommit = 0;
    private editOrigin: DrawElement | null = null;
    private size = { w: 800, h: 600 };

    constructor(private measure: Measure, elements: DrawElement[] = []) {
        this.saved = elements;
        this.state = {
            elements,
            selected: [],
            tool: "select",
            keepTool: false,
            style: DEFAULT_STYLE,
            view: { x: 0, y: 0, zoom: 1 },
            editing: null,
            marquee: null,
            lasso: null,
            guides: [],
            erasing: new Set(),
            bindTo: null,
            grid: false,
            canUndo: false,
            canRedo: false,
        };
    }

    /* ---------- state ---------- */

    getState = () => this.state;

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => void this.listeners.delete(listener);
    };

    private set(patch: Partial<DrawState>) {
        this.state = { ...this.state, ...patch };
        this.listeners.forEach((listener) => listener());
    }

    get busy() {
        return this.gesture !== null;
    }

    /** Something is being moved or resized, so handles would only be in the way. */
    get dragging() {
        return !!this.gesture?.moved && this.gesture.kind !== "pan";
    }

    selection = () => pick(this.state.elements, this.state.selected);

    /** What the style panel shows: the selection's style, or the one for the next element. */
    activeStyle = (): DrawStyle => this.selection()[0] ?? this.state.style;

    toWorld = (p: Point): Point => {
        const { x, y, zoom } = this.state.view;
        return { x: (p.x - x) / zoom, y: (p.y - y) / zoom };
    };

    toScreen = (p: Point): Point => {
        const { x, y, zoom } = this.state.view;
        return { x: p.x * zoom + x, y: p.y * zoom + y };
    };

    /* ---------- history ---------- */

    /** Record a step. Quick repeats with the same key, such as dragging a slider, become one step. */
    private commit(key = "", patch: Partial<DrawState> = {}) {
        const { elements } = { ...this.state, ...patch };
        if (elements !== this.saved) {
            const now = Date.now();
            if (!key || key !== this.lastKey || now - this.lastCommit > 1000) {
                this.past = [...this.past, this.saved].slice(-HISTORY);
            }
            this.future = [];
            this.saved = elements;
            this.lastKey = key;
            this.lastCommit = now;
        }
        this.set({ ...patch, canUndo: this.past.length > 0, canRedo: this.future.length > 0 });
    }

    private step(from: DrawElement[][], to: DrawElement[][]) {
        if (this.gesture) return;
        this.finishText();
        const elements = from.pop();
        if (!elements) return;
        to.push(this.saved);
        this.saved = elements;
        this.lastKey = "";
        this.set({
            elements,
            selected: this.state.selected.filter((id) => elements.some((el) => el.id === id)),
            canUndo: this.past.length > 0,
            canRedo: this.future.length > 0,
        });
    }

    undo = () => this.step(this.past, this.future);
    redo = () => this.step(this.future, this.past);

    /* ---------- view ---------- */

    setSize(w: number, h: number) {
        this.size = { w, h };
    }

    panBy(dx: number, dy: number) {
        const { view } = this.state;
        this.set({ view: { ...view, x: view.x + dx, y: view.y + dy } });
    }

    /** Zoom so the world point under `at` (default: the middle of the screen) stays put. */
    zoomTo(zoom: number, at: Point = { x: this.size.w / 2, y: this.size.h / 2 }) {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
        const world = this.toWorld(at);
        this.set({ view: { zoom: next, x: at.x - world.x * next, y: at.y - world.y * next } });
    }

    zoomBy = (factor: number, at?: Point) => this.zoomTo(this.state.view.zoom * factor, at);

    /** Show the whole drawing. */
    fit = (padding = 80) => {
        const b = boundsOfElements(this.state.elements);
        const { w, h } = this.size;
        if (!b) return this.set({ view: { x: 0, y: 0, zoom: 1 } });
        const room = Math.min(padding, w / 14, h / 6) * 2;
        const zoom = Math.max(MIN_ZOOM, Math.min(1, (w - room) / Math.max(b.w, 1), (h - room) / Math.max(b.h, 1)));
        const c = center(b);
        this.set({ view: { zoom, x: w / 2 - c.x * zoom, y: h / 2 - c.y * zoom } });
    };

    /* ---------- settings ---------- */

    setTool = (tool: Tool) => {
        this.cancel();
        this.finishText();
        const selecting = tool === "select" || tool === "hand" || tool === "lasso";
        this.set({ tool, selected: selecting ? this.state.selected : [] });
    };

    toggleKeepTool = () => this.set({ keepTool: !this.state.keepTool });
    toggleGrid = () => this.set({ grid: !this.state.grid });

    setStyle(patch: Partial<DrawStyle>) {
        const { elements, selected, style } = this.state;
        const chosen = new Set(selected);
        const next = elements.map((el) => (chosen.has(el.id) && !el.locked ? fitText({ ...el, ...patch }, this.measure) : el));
        this.commit(`style:${Object.keys(patch)}`, {
            style: { ...style, ...patch },
            elements: selected.length ? updateConnectors(next) : elements,
        });
    }

    /* ---------- editing the drawing ---------- */

    select = (ids: string[]) => this.set({ selected: withGroups(this.state.elements, ids) });
    selectAll = () => {
        this.setTool("select");
        this.set({ selected: this.state.elements.filter((el) => !el.locked).map((el) => el.id) });
    };

    private change(elements: DrawElement[], selected = this.state.selected, key = "") {
        this.commit(key, { elements, selected });
    }

    remove = (ids = this.state.selected) => {
        const gone = new Set(ids.filter((id) => !this.state.elements.find((el) => el.id === id)?.locked));
        if (gone.size) this.change(updateConnectors(this.state.elements.filter((el) => !gone.has(el.id))), this.state.selected.filter((id) => !gone.has(id)));
    };

    clear = () => this.change([], []);

    /** Replace everything, as one step that can be undone. */
    load = (elements: DrawElement[]) => {
        this.finishText();
        // Fonts can measure differently on another computer.
        this.change(updateConnectors(elements.map((el) => fitText(el, this.measure))), []);
        this.fit();
    };

    duplicate = () => {
        const copies = copyElements(this.selection(), GRID, GRID);
        if (copies.length) this.insert(copies);
    };

    /** Add elements on top and select them. With `at`, they are centred there. */
    insert(items: DrawElement[], at?: Point) {
        const b = boundsOfElements(items);
        if (!b) return;
        const c = center(b);
        const placed = at ? items.map((el) => ({ ...el, x: el.x + at.x - c.x, y: el.y + at.y - c.y })) : items;
        this.finishText();
        this.change([...this.state.elements, ...placed], placed.map((el) => el.id));
        this.set({ tool: "select" });
    }

    paste = (items: readonly DrawElement[], at?: Point) => this.insert(copyElements(items, GRID, GRID), at);

    insertText(text: string, at: Point) {
        const el = fitText({ ...this.make("text", at), align: "left", text }, this.measure);
        this.insert([el], at);
    }

    insertImage(src: string, width: number, height: number, at: Point) {
        const room = Math.min(1, (this.size.w * 0.6) / this.state.view.zoom / width, (this.size.h * 0.6) / this.state.view.zoom / height);
        this.insert([{ ...this.make("image", at), w: width * room, h: height * room, src }], at);
    }

    middleOfView = () => this.toWorld({ x: this.size.w / 2, y: this.size.h / 2 });

    arrange = (move: LayerMove) => this.change(reorder(this.state.elements, this.state.selected, move));
    moveLayer = (id: string, targetId: string) => {
        if (id !== targetId) this.change(moveToLayer(this.state.elements, id, targetId));
    };
    align = (to: Alignment) => this.change(alignElements(this.state.elements, this.state.selected, to));
    distribute = (axis: "x" | "y") => this.change(distributeElements(this.state.elements, this.state.selected, axis));

    private edit(patch: (el: DrawElement) => DrawElement) {
        this.change(this.state.elements.map((el) => (this.state.selected.includes(el.id) ? patch(el) : el)));
    }

    group = () => {
        const group = newId();
        if (this.state.selected.length > 1) this.edit((el) => ({ ...el, group }));
    };
    ungroup = () => this.edit((el) => ({ ...el, group: undefined }));
    toggleLock = () => {
        const locked = !this.selection().every((el) => el.locked);
        this.edit((el) => ({ ...el, locked: locked || undefined }));
    };

    nudge(dx: number, dy: number) {
        const ids = this.selection().filter((el) => !el.locked).map((el) => el.id);
        if (ids.length) this.change(this.shifted(this.loosened(ids), ids, dx, dy), this.state.selected, "nudge");
    }

    private shifted(elements: readonly DrawElement[], ids: readonly string[], dx: number, dy: number) {
        const moving = new Set(ids);
        return updateConnectors(elements.map((el) => (moving.has(el.id) ? { ...el, x: el.x + dx, y: el.y + dy } : el)));
    }

    /** An arrow moved without its shapes lets go of them. */
    private loosened(ids: readonly string[]) {
        return this.state.elements.map((el) => {
            if (!ids.includes(el.id) || !isLinear(el)) return el;
            const keep = (id?: string) => (id && ids.includes(id) ? id : undefined);
            return { ...el, startId: keep(el.startId), endId: keep(el.endId) };
        });
    }

    private make(type: ElementType, at: Point): DrawElement {
        return { ...this.state.style, id: newId(), seed: newSeed(), type, x: at.x, y: at.y, w: 0, h: 0, angle: 0 };
    }

    /* ---------- text ---------- */

    editText(id: string) {
        const el = this.state.elements.find((other) => other.id === id);
        if (!el || el.locked || !(isShape(el) || el.type === "text")) return;
        this.editOrigin = el;
        this.set({ editing: id, selected: [id], tool: "select" });
    }

    private newText(at: Point) {
        const { fontSize } = this.state.style;
        const el = fitText({ ...this.make("text", { x: at.x, y: at.y - (fontSize * LINE_HEIGHT) / 2 }), align: "left", text: "" }, this.measure);
        this.set({ elements: [...this.state.elements, el] });
        this.editText(el.id);
    }

    typeText(text: string) {
        const { editing, elements } = this.state;
        if (!editing || !this.editOrigin) return;
        // Always from the shape's own size, so it shrinks back when text is deleted.
        const next = fitText({ ...this.editOrigin, text }, this.measure);
        this.set({ elements: updateConnectors(elements.map((el) => (el.id === editing ? next : el))) });
    }

    finishText = () => {
        const { editing, elements } = this.state;
        if (!editing) return;
        const el = elements.find((other) => other.id === editing);
        const origin = this.editOrigin;
        this.editOrigin = null;
        const empty = !el?.text?.trim();
        if (el?.type === "text" && empty) {
            const left = updateConnectors(elements.filter((other) => other.id !== editing));
            // Text that was never typed leaves no trace in the history.
            if (!this.saved.some((other) => other.id === editing)) this.set({ elements: this.saved, editing: null, selected: [] });
            else this.commit("", { elements: left, editing: null, selected: [] });
        } else if (origin && (el?.text ?? "") === (origin.text ?? "") && this.saved.includes(origin)) {
            this.set({ elements: this.saved, editing: null });
        } else {
            this.commit("", { editing: null, elements: elements.map((other) => (other.id === editing && empty ? { ...other, text: undefined } : other)) });
        }
    };

    /* ---------- handles ---------- */

    private selectionBox(): { box: Box; angle: number } | null {
        const chosen = this.selection();
        if (!chosen.length) return null;
        if (chosen.length === 1) return { box: chosen[0], angle: chosen[0].angle };
        return { box: boundsOfElements(chosen)!, angle: 0 };
    }

    /** Everything the selection can be grabbed by, in world coordinates. */
    handles(): HandleSpot[] {
        const { editing, view, tool } = this.state;
        const chosen = this.selection();
        if (!chosen.length || editing || tool !== "select" || chosen.some((el) => el.locked)) return [];
        if (chosen.length === 1 && isLinear(chosen[0])) {
            const [el] = chosen;
            const points = worldPoints(el);
            if (el.route === "elbow") return [0, points.length - 1].map((index) => ({ kind: "point", at: points[index], index }));
            const middles = points.slice(1).flatMap((p, i): HandleSpot[] =>
                distance(p, points[i]) * view.zoom < 50 ? [] : [{ kind: "middle", at: { x: (p.x + points[i].x) / 2, y: (p.y + points[i].y) / 2 }, index: i + 1 }],
            );
            return [...points.map((at, index): HandleSpot => ({ kind: "point", at, index })), ...middles];
        }
        const { box, angle } = this.selectionBox()!;
        const c = center(box);
        const pad = HANDLE_PAD / view.zoom;
        return [
            ...CORNERS.map((handle): HandleSpot => ({ kind: "corner", handle, at: rotate(handlePoint(box, handle, pad), c, angle) })),
            { kind: "rotate", at: rotate({ x: c.x, y: box.y - pad - ROTATE_REACH / view.zoom }, c, angle) },
        ];
    }

    /** The selection frame's corners, for drawing it. */
    frame(): Point[] | null {
        const chosen = this.selection();
        if (!chosen.length || (chosen.length === 1 && isLinear(chosen[0]) && !chosen[0].locked)) return null;
        const { box, angle } = this.selectionBox()!;
        const pad = HANDLE_PAD / this.state.view.zoom;
        return CORNERS.map((handle) => rotate(handlePoint(box, handle, pad), center(box), angle));
    }

    private grabAt(p: Point, touch?: boolean): Grab | null {
        const reach = (touch ? 20 : 10) / this.state.view.zoom;
        const spots = this.handles();
        let best: HandleSpot | null = null;
        for (const spot of spots) {
            const near = distance(p, spot.at);
            // A real point wins over the "add a point" dot beside it.
            if (near <= reach && (!best || near < distance(p, best.at)) && !(best?.kind === "point" && spot.kind === "middle")) best = spot;
        }
        if (best?.kind === "corner") return { kind: "corner", handle: best.handle! };
        if (best?.kind === "rotate") return { kind: "rotate" };
        if (best) return best.kind === "point" ? { kind: "point", index: best.index! } : { kind: "middle", index: best.index! };
        const [only, second] = this.selection();
        if (!spots.length || second || isLinear(only)) return null;
        const pad = HANDLE_PAD / this.state.view.zoom;
        const c = center(only);
        for (const handle of EDGES) {
            if (only.type === "text" && (handle === "n" || handle === "s")) continue;
            const [a, b] = CORNERS.filter((corner) => corner.includes(handle)).map((corner) => rotate(handlePoint(only, corner, pad), c, only.angle));
            if (segmentDistance(p, a, b) <= reach / 2) return { kind: "edge", handle };
        }
        return null;
    }

    /** The mouse pointer to show at a screen position. */
    cursorAt(screen: Point): string {
        const { tool, elements, view } = this.state;
        if (this.gesture?.kind === "pan") return "grabbing";
        if (this.gesture?.kind === "rotate") return "grabbing";
        if (tool === "hand") return "grab";
        if (tool === "text") return "text";
        if (tool !== "select") return "crosshair";
        const p = this.toWorld(screen);
        const grab = this.grabAt(p);
        if (grab?.kind === "rotate") return "grab";
        if (grab?.kind === "point" || grab?.kind === "middle") return "pointer";
        if (grab) {
            const [only, second] = this.selection();
            const turn = second ? 0 : only.angle;
            const base = { e: 0, w: 0, se: 45, nw: 45, s: 90, n: 90, sw: 135, ne: 135 }[grab.handle];
            const direction = Math.round((((base + (turn * 180) / Math.PI) % 180) + 180) / 45) % 4;
            return ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"][direction];
        }
        return hitElement(elements, p, 6 / view.zoom) ? "move" : "default";
    }

    /** The element under a screen position, locked ones too. */
    elementAt = (screen: Point) => hitElement(this.state.elements, this.toWorld(screen), 6 / this.state.view.zoom, true);

    /* ---------- pointer ---------- */

    private snapped(p: Point, mods: Modifiers): Point {
        if (!this.state.grid || mods.ctrl) return p;
        return { x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID };
    }

    private bindable(p: Point, not?: string) {
        const reach = 10 / this.state.view.zoom;
        const { elements } = this.state;
        for (let i = elements.length - 1; i >= 0; i--) if (elements[i].id !== not && isBindable(elements[i]) && contains(elements[i], p, reach)) return elements[i].id;
        return undefined;
    }

    pointerDown(screen: Point, mods: Modifiers = {}) {
        if (this.gesture?.kind === "line" && this.gesture.placing) {
            this.pointerMove(screen, mods);
            this.gesture.placing = false;
            return;
        }
        if (this.gesture) return;
        this.finishText();
        const { elements, tool, selected, view } = this.state;
        const p = this.toWorld(screen);
        const common = { before: elements, selectedBefore: this.state.selected, start: p, startScreen: screen, moved: false };
        const reach = (mods.touch ? 14 : 6) / view.zoom;

        if (mods.pan || tool === "hand") this.gesture = { ...common, kind: "pan", last: screen };
        else if (tool === "select") this.beginSelect(p, common, reach, mods);
        else if (tool === "lasso") {
            this.gesture = { ...common, kind: "lasso", base: mods.shift ? selected : [], points: [p] };
            this.set({ lasso: [p], selected: mods.shift ? selected : [] });
        } else if (tool === "eraser") {
            this.gesture = { ...common, kind: "erase", last: p };
            this.eraseAlong(p, p);
        } else if (tool === "text") this.gesture = { ...common, kind: "text" };
        else if (tool === "pen") {
            const element = withPoints(this.make("pen", p), [p]);
            this.gesture = { ...common, kind: "pen", element, points: [p] };
            this.set({ elements: [...elements, element], selected: [] });
        } else if (tool === "arrow" || tool === "line") {
            const start = this.snapped(p, mods);
            const heads = tool === "line" ? { startHead: "none" as const, endHead: "none" as const } : {};
            const element = { ...withPoints(this.make(tool, start), [start, start]), ...heads, startId: this.bindable(p) };
            this.gesture = { ...common, start, kind: "line", element, placing: false };
        } else {
            const start = this.snapped(p, mods);
            this.gesture = { ...common, start, kind: "shape", element: this.make(tool, start) };
        }
        // Lets the page switch the pointer to "grabbing" at once.
        this.set({});
    }

    private beginSelect(p: Point, common: Pick<Gesture, "before" | "selectedBefore" | "start" | "startScreen" | "moved">, reach: number, mods: Modifiers) {
        const { elements, selected } = this.state;
        const grab = this.grabAt(p, mods.touch);
        if (grab) {
            const { box, angle } = this.selectionBox()!;
            const [only, second] = this.selection();
            const about = center(box);
            if (grab.kind === "rotate") {
                this.gesture = { ...common, kind: "rotate", ids: selected, about, from: Math.atan2(p.y - about.y, p.x - about.x) };
            } else if (grab.kind === "point" || grab.kind === "middle") {
                const points = worldPoints(only);
                if (grab.kind === "middle") points.splice(grab.index, 0, p);
                this.gesture = { ...common, kind: "point", origin: withPoints(only, points), index: grab.index };
            } else {
                // Keep the distance between pointer and corner, so the shape doesn't jump when grabbed.
                const corner = rotate(handlePoint(box, grab.handle), about, angle);
                const offset = { x: corner.x - p.x, y: corner.y - p.y };
                this.gesture = second
                    ? { ...common, kind: "scale", ids: selected, bounds: box, handle: grab.handle, offset }
                    : { ...common, kind: "resize", origin: only, handle: grab.handle, offset };
            }
            return;
        }
        const chosen = this.selection();
        const inSelection = chosen.length > 1 && !mods.shift && insideBox(p, boundsOfElements(chosen)!);
        const hit = hitElement(elements, p, reach);
        if (!hit && !inSelection) {
            const base = mods.shift ? selected : [];
            this.gesture = { ...common, kind: "marquee", base };
            this.set({ selected: base });
            return;
        }
        let ids = selected;
        if (hit) {
            const family = withGroups(elements, [hit.id]);
            if (mods.shift) {
                this.set({ selected: selected.includes(hit.id) ? selected.filter((id) => !family.includes(id)) : [...new Set([...selected, ...family])] });
                return;
            }
            if (!selected.includes(hit.id)) ids = family;
            this.set({ selected: ids });
        }
        const free = pick(elements, ids).filter((el) => !el.locked);
        if (!free.length) return;
        let moving = free.map((el) => el.id);
        let base = this.loosened(moving);
        if (mods.alt) {
            const copies = copyElements(free, 0, 0);
            moving = copies.map((el) => el.id);
            base = [...elements, ...copies];
        }
        this.gesture = { ...common, kind: "move", base, ids: moving, bounds: boundsOfElements(free)!, clicked: hit?.id ?? null };
    }

    pointerMove(screen: Point, mods: Modifiers = {}) {
        const g = this.gesture;
        if (!g) return;
        const { view } = this.state;
        const p = this.toWorld(screen);
        if (!g.moved && distance(screen, g.startScreen) < (mods.touch ? 8 : 3)) return;
        g.moved = true;

        switch (g.kind) {
            case "pan":
                this.panBy(screen.x - g.last.x, screen.y - g.last.y);
                g.last = screen;
                break;
            case "move": {
                let dx = p.x - g.start.x;
                let dy = p.y - g.start.y;
                if (mods.shift) [dx, dy] = Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy];
                let guides: Guide[] = [];
                const box = { ...g.bounds, x: g.bounds.x + dx, y: g.bounds.y + dy };
                if (this.state.grid && !mods.ctrl) {
                    const to = this.snapped(box, mods);
                    if (dx) dx += to.x - box.x;
                    if (dy) dy += to.y - box.y;
                } else if (!mods.ctrl && !mods.shift) {
                    const others = g.base.filter((el) => !g.ids.includes(el.id) && !isLinear(el) && el.type !== "pen").map(elementBounds);
                    const snap = snapBox(box, others, 6 / view.zoom);
                    dx += snap.dx;
                    dy += snap.dy;
                    guides = snap.guides;
                }
                this.set({ elements: this.shifted(g.base, g.ids, dx, dy), selected: g.ids, guides });
                break;
            }
            case "resize": {
                const to = this.snapped({ x: p.x + g.offset.x, y: p.y + g.offset.y }, mods);
                this.replace(g.before, [this.resized(g.origin, g.handle, to, mods)]);
                break;
            }
            case "scale": {
                const to = { x: p.x + g.offset.x, y: p.y + g.offset.y };
                this.replace(g.before, scaleElements(pick(g.before, g.ids), g.bounds, g.handle, to).map((el) => fitText(el, this.measure)));
                break;
            }
            case "rotate": {
                let by = Math.atan2(p.y - g.about.y, p.x - g.about.x) - g.from;
                const chosen = pick(g.before, g.ids);
                const start = chosen.length === 1 ? chosen[0].angle : 0;
                const step = Math.PI / 12;
                const nearest = Math.round((start + by) / step) * step;
                // Straight positions pull a little, so it is easy to turn something back upright.
                if (mods.shift || Math.abs(start + by - Math.round((start + by) / (Math.PI / 2)) * (Math.PI / 2)) < 0.05) by = nearest - start;
                this.replace(g.before, rotateElements(chosen, g.about, by));
                break;
            }
            case "point": {
                const points = worldPoints(g.origin);
                const last = points.length - 1;
                const beside = points[g.index === 0 ? 1 : g.index - 1];
                points[g.index] = mods.shift ? straighten(beside, p) : this.snapped(p, mods);
                const el = withPoints(g.origin, points);
                const other = g.index === 0 ? el.endId : g.index === last ? el.startId : undefined;
                const target = (g.index === 0 || g.index === last) && !mods.ctrl ? this.bindable(p, other) : undefined;
                if (g.index === 0) el.startId = target;
                if (g.index === last) el.endId = target;
                this.replace(g.before, [el]);
                this.set({ bindTo: target ?? null });
                break;
            }
            case "marquee": {
                const marquee = boxFrom(g.start, p);
                const inside = g.before.filter((el) => !el.locked && insideMarquee(el, marquee)).map((el) => el.id);
                this.set({ marquee, selected: [...new Set([...g.base, ...withGroups(g.before, inside)])] });
                break;
            }
            case "lasso": {
                g.points = [...g.points, p];
                const inside = g.before.filter((el) => !el.locked && insideLasso(el, g.points)).map((el) => el.id);
                this.set({ lasso: g.points, selected: [...new Set([...g.base, ...withGroups(g.before, inside)])] });
                break;
            }
            case "erase":
                this.eraseAlong(g.last, p);
                g.last = p;
                break;
            case "pen":
                g.points = mods.shift ? [g.points[0], p] : [...g.points, p];
                this.set({ elements: [...g.before, withPoints(g.element, g.points)] });
                break;
            case "shape": {
                let to = this.snapped(p, mods);
                if (mods.shift) {
                    const side = Math.max(Math.abs(to.x - g.start.x), Math.abs(to.y - g.start.y));
                    to = { x: g.start.x + side * (to.x < g.start.x ? -1 : 1), y: g.start.y + side * (to.y < g.start.y ? -1 : 1) };
                }
                const from = mods.alt ? { x: 2 * g.start.x - to.x, y: 2 * g.start.y - to.y } : g.start;
                this.set({ elements: [...g.before, { ...g.element, ...boxFrom(from, to) }], selected: [g.element.id] });
                break;
            }
            case "line": {
                const to = mods.shift ? straighten(g.start, p) : this.snapped(p, mods);
                const endId = mods.ctrl ? undefined : this.bindable(p, g.element.startId);
                const el = { ...withPoints(g.element, [g.start, to]), endId };
                this.set({ elements: updateConnectors([...g.before, el]), selected: [], bindTo: endId ?? null });
                break;
            }
        }
    }

    private resized(origin: DrawElement, handle: Handle, to: Point, mods: Modifiers): DrawElement {
        const corner = CORNERS.includes(handle);
        const text = origin.type === "text";
        // Pictures, text and handwriting keep their proportions from a corner; Shift does the opposite.
        const natural = corner && (text || origin.type === "image" || origin.type === "pen");
        const keepRatio = text ? corner : natural !== !!mods.shift;
        const el = resizeElement(origin, handle, to, { keepRatio, fromCenter: mods.alt });
        if (text && corner) {
            const scale = Math.max(6 / origin.fontSize, el.h / origin.h);
            return { ...el, ...sized(el, origin.w * scale, origin.h * scale, handle), fontSize: origin.fontSize * scale };
        }
        if (text) return fitText({ ...el, fixedWidth: true }, this.measure);
        // A label sets the smallest height, growing towards the edge being dragged.
        const fitted = fitText(el, this.measure);
        return fitted !== el && handle.includes("n") && !el.angle ? { ...fitted, y: el.y + el.h - fitted.h } : fitted;
    }

    private replace(before: DrawElement[], changed: DrawElement[]) {
        const byId = new Map(changed.map((el) => [el.id, el]));
        this.set({ elements: updateConnectors(before.map((el) => byId.get(el.id) ?? el)) });
    }

    private eraseAlong(a: Point, b: Point) {
        const { elements, view } = this.state;
        const reach = 8 / view.zoom;
        const steps = Math.max(1, Math.ceil(distance(a, b) / reach));
        const erasing = new Set(this.state.erasing);
        for (let i = 0; i <= steps; i++) {
            const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps };
            const hit = hitElement(elements.filter((el) => !erasing.has(el.id)), p, reach);
            if (hit) withGroups(elements, [hit.id]).forEach((id) => erasing.add(id));
        }
        if (erasing.size !== this.state.erasing.size) this.set({ erasing });
    }

    pointerUp(screen: Point, mods: Modifiers = {}) {
        const g = this.gesture;
        if (!g || (g.kind === "line" && g.placing)) return;
        if (g.kind === "line" && !g.moved) {
            // A click instead of a drag: the end follows the pointer until the next click.
            g.placing = true;
            return;
        }
        this.gesture = null;
        const { elements, keepTool, erasing } = this.state;
        const rest = { marquee: null, lasso: null, guides: [], bindTo: null, erasing: new Set<string>() };
        const tool = keepTool ? this.state.tool : "select";

        switch (g.kind) {
            case "shape": {
                if (g.moved) return this.commit("", { ...rest, tool });
                const h = g.element.type === "rectangle" ? SHAPE_SIZE.h : SHAPE_SIZE.h * 1.2;
                const el = { ...g.element, x: g.start.x - SHAPE_SIZE.w / 2, y: g.start.y - h / 2, w: SHAPE_SIZE.w, h };
                return this.commit("", { ...rest, tool, elements: [...g.before, el], selected: [el.id] });
            }
            case "line":
                return this.commit("", { ...rest, tool, selected: keepTool ? [] : [g.element.id] });
            case "pen": {
                const el = withPoints(g.element, simplify(g.points, 0.6 / this.state.view.zoom));
                return this.commit("", { ...rest, elements: [...g.before, el] });
            }
            case "erase": {
                const gone = elements.filter((el) => !erasing.has(el.id));
                return this.commit("", { ...rest, elements: erasing.size ? updateConnectors(gone) : elements });
            }
            case "text": {
                this.set(rest);
                const p = this.toWorld(screen);
                const hit = hitElement(elements, p, 0);
                if (hit && (isShape(hit) || hit.type === "text")) this.editText(hit.id);
                else this.newText(this.snapped(p, mods));
                return;
            }
            case "move":
                // A plain click inside a multiple selection picks out the clicked element.
                if (!g.moved) return this.set({ ...rest, ...(g.clicked && !mods.shift && { selected: withGroups(elements, [g.clicked]) }) });
                return this.commit("", rest);
            case "pan":
                return this.set(rest);
            case "lasso":
                // Ready to move or resize what was caught.
                return this.set({ ...rest, tool: this.state.selected.length ? "select" : "lasso" });
            default:
                return this.commit("", rest);
        }
    }

    /** Give up the current drag and put everything back. */
    cancel = () => {
        const g = this.gesture;
        if (!g) return false;
        this.gesture = null;
        this.set({ elements: g.before, marquee: null, lasso: null, guides: [], bindTo: null, erasing: new Set(), selected: g.selectedBefore });
        return true;
    };

    doubleClick(screen: Point) {
        if (this.state.tool !== "select" || this.gesture) return;
        const p = this.toWorld(screen);
        const [only, second] = this.selection();
        if (only && !second && isLinear(only) && !only.locked) {
            const grab = this.grabAt(p);
            const points = worldPoints(only);
            if (grab?.kind === "point" && grab.index > 0 && grab.index < points.length - 1) {
                this.replace(this.state.elements, [withPoints(only, without(points, points[grab.index]))]);
                this.commit();
                return;
            }
        }
        const hit = hitElement(this.state.elements, p, 6 / this.state.view.zoom);
        if (!hit) this.newText(p);
        else this.editText(hit.id);
    }
}

/** Turn a line to the nearest 15 degrees. */
function straighten(from: Point, to: Point): Point {
    const step = Math.PI / 12;
    const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step;
    const length = distance(from, to);
    return { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
}

/** Give a box a new size while keeping the corner opposite `handle` in place, before rotation. */
function sized(el: DrawElement, w: number, h: number, handle: Handle): Box {
    return { x: handle.includes("w") ? el.x + el.w - w : el.x, y: handle.includes("n") ? el.y + el.h - h : el.y, w, h };
}
