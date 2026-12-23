import { beforeEach, describe, expect, it, vi } from "vitest";
import { DrawEditor, type Modifiers, type Tool } from "@/lib/draw/editor";
import { DEFAULT_STYLE, type DrawElement, type Point } from "@/lib/draw/elements";
import { center, elementBounds, handlePoint, resizeElement, rotate, updateConnectors, worldPoints } from "@/lib/draw/geometry";
import type { Measure } from "@/lib/draw/text";

const measure: Measure = (text, size) => text.length * size * 0.5;
const box = (id: string, x: number, y: number, w = 100, h = 60, more: Partial<DrawElement> = {}): DrawElement => ({
    ...DEFAULT_STYLE, id, type: "rectangle", x, y, w, h, angle: 0, seed: 1, ...more,
});

let editor: DrawEditor;
const els = () => editor.getState().elements;
const el = (id: string) => els().find((e) => e.id === id)!;
const last = () => els()[els().length - 1];
const p = (x: number, y: number): Point => ({ x, y });

function drag(from: Point, to: Point, mods: Modifiers = {}) {
    editor.pointerDown(from, mods);
    editor.pointerMove(p((from.x + to.x) / 2, (from.y + to.y) / 2), mods);
    editor.pointerMove(to, mods);
    editor.pointerUp(to, mods);
}
function click(at: Point, mods: Modifiers = {}) {
    editor.pointerDown(at, mods);
    editor.pointerUp(at, mods);
}
function use(tool: Tool) {
    editor.setTool(tool);
}

beforeEach(() => {
    editor = new DrawEditor(measure);
});

describe("drawing", () => {
    it.each(["rectangle", "diamond", "ellipse"] as const)("draws a %s in any direction and goes back to select", (tool) => {
        use(tool);
        drag(p(200, 150), p(100, 50));
        expect(last()).toMatchObject({ type: tool, x: 100, y: 50, w: 100, h: 100 });
        expect(editor.getState()).toMatchObject({ tool: "select", selected: [last().id] });
    });

    it("places a normal-sized shape on a plain click", () => {
        use("rectangle");
        click(p(300, 300));
        expect(center(last())).toEqual(p(300, 300));
        expect(last().w).toBeGreaterThan(100);
    });

    it("draws freehand strokes as strokes and keeps the pen", () => {
        use("pen");
        editor.pointerDown(p(0, 0));
        for (let i = 1; i <= 50; i++) editor.pointerMove(p(i * 4, Math.sin(i / 5) * 40));
        editor.pointerUp(p(200, 0));
        expect(last().type).toBe("pen");
        expect(last().points!.length).toBeGreaterThan(5);
        expect(last().points!.length).toBeLessThan(51);
        expect(editor.getState().tool).toBe("pen");
    });

    it("draws arrows and lines by dragging or by two clicks", () => {
        use("arrow");
        drag(p(0, 0), p(100, 50));
        expect(last()).toMatchObject({ type: "arrow", endHead: "arrow" });
        expect(worldPoints(last())).toEqual([p(0, 0), p(100, 50)]);
        use("line");
        click(p(200, 0));
        editor.pointerMove(p(260, 80));
        click(p(300, 100));
        expect(last()).toMatchObject({ type: "line", endHead: "none" });
        expect(worldPoints(last())).toEqual([p(200, 0), p(300, 100)]);
        expect(els()).toHaveLength(2);
    });

    it("Shift makes squares and straight lines", () => {
        use("rectangle");
        drag(p(0, 0), p(100, 40), { shift: true });
        expect(last()).toMatchObject({ w: 100, h: 100 });
        use("arrow");
        drag(p(0, 200), p(100, 204), { shift: true });
        expect(last().h).toBeCloseTo(0);
    });

    it("keeps the tool when asked", () => {
        editor.toggleKeepTool();
        use("ellipse");
        drag(p(0, 0), p(50, 50));
        expect(editor.getState().tool).toBe("ellipse");
    });

    it("Escape during a drag leaves nothing behind", () => {
        use("rectangle");
        editor.pointerDown(p(0, 0));
        editor.pointerMove(p(90, 90));
        expect(els()).toHaveLength(1);
        expect(editor.cancel()).toBe(true);
        expect(els()).toHaveLength(0);
        expect(editor.getState().canUndo).toBe(false);
    });
});

describe("two fingers", () => {
    it("starting to pinch keeps what was selected", () => {
        editor.load([box("a", 0, 0)]);
        editor.select(["a"]);
        editor.pointerDown(editor.toScreen(p(300, 300)));
        editor.cancel();
        expect(editor.getState().selected).toEqual(["a"]);
    });
});

describe("selecting", () => {
    beforeEach(() => editor.load([box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)]));
    const at = (id: string) => editor.toScreen(center(el(id)));

    it("selects an empty shape by clicking inside it, adds with Shift, and clears on empty canvas", () => {
        click(at("a"));
        expect(editor.getState().selected).toEqual(["a"]);
        click(at("b"), { shift: true });
        expect(editor.getState().selected).toEqual(["a", "b"]);
        click(at("a"), { shift: true });
        expect(editor.getState().selected).toEqual(["b"]);
        click(editor.toScreen(p(150, 300)));
        expect(editor.getState().selected).toEqual([]);
    });

    it("a big empty frame does not cover what is inside it", () => {
        editor.load([box("small", 100, 100, 40, 40), box("frame", 0, 0, 400, 400)]);
        click(editor.toScreen(p(120, 120)));
        expect(editor.getState().selected).toEqual(["small"]);
        click(editor.toScreen(p(300, 300)));
        expect(editor.getState().selected).toEqual(["frame"]);
    });

    it("selects with a rectangle", () => {
        drag(editor.toScreen(p(-20, -20)), editor.toScreen(p(320, 80)));
        expect(editor.getState().selected).toEqual(["a", "b"]);
        expect(editor.getState().marquee).toBeNull();
    });

    it("selects with a lasso drawn around things", () => {
        use("lasso");
        const loop = [p(-20, -20), p(120, -20), p(150, 120), p(380, 120), p(380, -30), p(520, -30), p(520, 160), p(-20, 160)];
        editor.pointerDown(editor.toScreen(loop[0]));
        loop.slice(1).forEach((q) => editor.pointerMove(editor.toScreen(q)));
        editor.pointerUp(editor.toScreen(loop[loop.length - 1]));
        expect(editor.getState().selected).toEqual(["a", "c"]);
        expect(editor.getState().tool).toBe("select");
    });

    it("moves, snaps to neighbours, and copies with Alt", () => {
        drag(at("a"), editor.toScreen(p(50, 230)));
        expect(el("a")).toMatchObject({ x: 0, y: 200 });
        drag(at("b"), editor.toScreen(p(250, 430)), { alt: true });
        expect(els()).toHaveLength(4);
        expect(el("b")).toMatchObject({ x: 200, y: 0 });
        expect(editor.getState().selected).toEqual([last().id]);
    });

    it("moves groups together and ignores locked elements", () => {
        editor.select(["a", "b"]);
        editor.group();
        editor.select(["c"]);
        editor.toggleLock();
        editor.select([]);
        drag(at("a"), editor.toScreen(p(50, 330)));
        expect([el("a").y, el("b").y, el("c").y]).toEqual([300, 300, 0]);
        click(at("c"));
        expect(editor.getState().selected).toEqual([]);
        expect(editor.elementAt(at("c"))?.id).toBe("c");
    });
});

describe("resizing", () => {
    const corners = { nw: "se", ne: "sw", se: "nw", sw: "ne" } as const;

    it.each(Object.entries(corners))("dragging the %s corner keeps the %s corner in place", (handle, opposite) => {
        editor.load([box("a", 100, 100, 200, 100)]);
        editor.zoomTo(1);
        editor.select(["a"]);
        const spot = editor.handles().find((h) => h.handle === handle)!;
        const before = el("a");
        const from = editor.toScreen(spot.at);
        const out = p(from.x + (handle.includes("e") ? 60 : -60), from.y + (handle.includes("s") ? 40 : -40));
        drag(from, out);
        expect(el("a").w).toBeCloseTo(260);
        expect(el("a").h).toBeCloseTo(140);
        const fixed = handlePoint(before, opposite as "nw");
        expect(handlePoint(el("a"), opposite as "nw").x).toBeCloseTo(fixed.x);
        expect(handlePoint(el("a"), opposite as "nw").y).toBeCloseTo(fixed.y);
    });

    it.each(["nw", "ne", "se", "sw", "n", "e", "s", "w"] as const)("%s keeps the opposite side in place on a rotated shape", (handle) => {
        const start = box("a", 50, 80, 120, 70, { angle: 0.6 });
        const opposite = handle.replace(/[nsew]/g, (c) => ({ n: "s", s: "n", e: "w", w: "e" })[c]!) as typeof handle;
        const onCanvas = (e: DrawElement, h: typeof handle) => rotate(handlePoint(e, h), center(e), e.angle);
        const grabbed = onCanvas(start, handle);
        const next = resizeElement(start, handle, p(grabbed.x + 25, grabbed.y - 13));
        expect(onCanvas(next, opposite).x).toBeCloseTo(onCanvas(start, opposite).x);
        expect(onCanvas(next, opposite).y).toBeCloseTo(onCanvas(start, opposite).y);
        if (handle.length === 2) {
            expect(onCanvas(next, handle).x).toBeCloseTo(grabbed.x + 25);
            expect(onCanvas(next, handle).y).toBeCloseTo(grabbed.y - 13);
        }
    });

    it("does not jump when a corner is grabbed slightly off", () => {
        editor.load([box("a", 100, 100, 200, 100)]);
        editor.select(["a"]);
        const spot = editor.toScreen(editor.handles().find((h) => h.handle === "se")!.at);
        drag(p(spot.x + 4, spot.y + 4), p(spot.x + 8, spot.y + 4));
        expect(el("a").w).toBeCloseTo(204);
        expect(el("a").h).toBeCloseTo(100);
    });

    it("sides change one direction, Shift keeps proportions, dragging across flips", () => {
        const start = box("a", 0, 0, 100, 50);
        expect(resizeElement(start, "e", p(150, 999))).toMatchObject({ x: 0, y: 0, w: 150, h: 50 });
        expect(resizeElement(start, "se", p(200, 60), { keepRatio: true })).toMatchObject({ w: 200, h: 100 });
        expect(resizeElement(start, "se", p(150, 75), { fromCenter: true })).toMatchObject({ x: -50, y: -25, w: 200, h: 100 });
        const pen = box("p", 0, 0, 100, 50, { type: "pen", points: [p(0, 0), p(100, 50)] });
        const flipped = resizeElement(pen, "e", p(-100, 0));
        expect(flipped).toMatchObject({ x: -100, w: 100 });
        expect(flipped.points).toEqual([p(100, 0), p(0, 50)]);
    });

    it("scales several elements together", () => {
        editor.load([box("a", 0, 0), box("b", 200, 100)]);
        editor.select(["a", "b"]);
        const spot = editor.handles().find((h) => h.handle === "se")!;
        const from = editor.toScreen(spot.at);
        drag(from, p(from.x + 300, from.y + 160));
        expect(el("a")).toMatchObject({ x: 0, y: 0 });
        expect(el("a").w).toBeCloseTo(200);
        expect(el("b").x).toBeCloseTo(400);
        expect(el("b").h).toBeCloseTo(120);
    });

    it("text grows from a corner and wraps from a side", () => {
        editor.load([box("t", 0, 0, 200, 26, { type: "text", text: "hello brave new world", align: "left" })]);
        const { w, fontSize } = el("t");
        editor.select(["t"]);
        const se = editor.toScreen(editor.handles().find((h) => h.handle === "se")!.at);
        drag(se, p(se.x + w, se.y + 26));
        expect(el("t").fontSize).toBeCloseTo(fontSize * 2);
        const b = el("t");
        const east = editor.toScreen(p(b.x + b.w + 6, b.y + b.h / 2));
        drag(east, p(east.x - b.w / 2, east.y));
        expect(el("t").fontSize).toBeCloseTo(b.fontSize);
        expect(el("t").h).toBeGreaterThan(b.h * 1.5);
    });

    it("rotates about the centre and settles at right angles", () => {
        editor.load([box("a", 100, 100, 200, 100)]);
        editor.select(["a"]);
        const c = editor.toScreen(center(el("a")));
        const spot = editor.toScreen(editor.handles().find((h) => h.kind === "rotate")!.at);
        drag(spot, p(c.x + 200, c.y + 3));
        expect(el("a").angle).toBeCloseTo(Math.PI / 2);
        expect(center(el("a"))).toEqual(p(200, 150));
    });
});

describe("connectors", () => {
    beforeEach(() => {
        editor.load([box("a", 0, 0), box("b", 300, 0)]);
        use("arrow");
        drag(editor.toScreen(p(50, 30)), editor.toScreen(p(350, 30)));
    });

    it("sticks to shapes and follows when they move or resize", () => {
        const arrow = last();
        expect(arrow).toMatchObject({ startId: "a", endId: "b" });
        expect(worldPoints(arrow)[0].x).toBeCloseTo(106);
        expect(worldPoints(arrow)[1].x).toBeCloseTo(294);
        drag(editor.toScreen(p(350, 30)), editor.toScreen(p(350, 330)));
        const end = worldPoints(el(arrow.id))[1];
        expect(end.y).toBeGreaterThan(290);
        expect(end.y).toBeLessThan(300);
        expect(end.x).toBeGreaterThan(300);
    });

    it("lets go when the shape is deleted or the arrow is dragged away", () => {
        const { id } = last();
        editor.remove(["b"]);
        expect(el(id)).toMatchObject({ startId: "a", endId: undefined });
        drag(editor.toScreen(p(150, 30)), editor.toScreen(p(150, 200)));
        expect(el(id).startId).toBeUndefined();
    });

    it("moves an end to another shape, adds a bend, and removes it with a double-click", () => {
        const { id } = last();
        editor.select([id]);
        const middle = editor.handles().find((h) => h.kind === "middle")!;
        drag(editor.toScreen(middle.at), editor.toScreen(p(200, 150)));
        expect(worldPoints(el(id))).toHaveLength(3);
        editor.doubleClick(editor.toScreen(p(200, 150)));
        expect(worldPoints(el(id))).toHaveLength(2);
        drag(editor.toScreen(worldPoints(el(id))[1]), editor.toScreen(p(200, 250)));
        expect(el(id).endId).toBeUndefined();
    });

    it("draws elbow connectors at right angles from the facing sides", () => {
        const next = updateConnectors([box("a", 0, 0), box("b", 0, 300), { ...last(), route: "elbow" }])[2];
        expect(next.axis).toBe("v");
        expect(worldPoints(next)).toEqual([p(50, 66), p(50, 294)]);
    });

    it("keeps copies connected to copies", () => {
        editor.selectAll();
        editor.duplicate();
        const [a, b, arrow] = editor.selection();
        expect(arrow).toMatchObject({ startId: a.id, endId: b.id });
    });
});

describe("text", () => {
    it("types text on the canvas and labels in shapes", () => {
        use("text");
        click(p(100, 100));
        editor.typeText("Hello");
        editor.finishText();
        expect(last()).toMatchObject({ type: "text", text: "Hello", w: 50 });
        editor.load([box("a", 0, 0, 100, 50)]);
        editor.doubleClick(editor.toScreen(p(50, 20)));
        editor.typeText("a long label that needs several lines");
        const tall = el("a").h;
        expect(tall).toBeGreaterThan(50);
        editor.typeText("ok");
        expect(el("a").h).toBe(50);
        editor.finishText();
        expect(el("a").text).toBe("ok");
    });

    it("leaves nothing when no text was typed", () => {
        use("text");
        click(p(100, 100));
        editor.finishText();
        expect(els()).toHaveLength(0);
        expect(editor.getState().canUndo).toBe(false);
    });
});

describe("erasing, layers and history", () => {
    beforeEach(() => editor.load([box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)]));

    it("erases what the pointer crosses, even when moving fast", () => {
        use("eraser");
        editor.pointerDown(editor.toScreen(p(-30, 30)));
        editor.pointerMove(editor.toScreen(p(320, 30)));
        expect([...editor.getState().erasing].sort()).toEqual(["a", "b"]);
        editor.pointerUp(editor.toScreen(p(320, 30)));
        expect(els().map((e) => e.id)).toEqual(["c"]);
        editor.undo();
        expect(els()).toHaveLength(3);
    });

    it("moves layers", () => {
        const order = () => els().map((e) => e.id).join("");
        editor.select(["a"]);
        editor.arrange("forward");
        expect(order()).toBe("bac");
        editor.arrange("front");
        expect(order()).toBe("bca");
        editor.arrange("backward");
        expect(order()).toBe("bac");
        editor.arrange("back");
        expect(order()).toBe("abc");
    });

    it("moves a layer to another one's place, as dragging in the layers list does", () => {
        const order = () => els().map((e) => e.id).join("");
        editor.moveLayer("a", "c");
        expect(order()).toBe("bca");
        editor.moveLayer("a", "b");
        expect(order()).toBe("abc");
        editor.moveLayer("b", "b");
        editor.moveLayer("b", "missing");
        expect(order()).toBe("abc");
    });

    it("undoes and redoes one gesture at a time", () => {
        drag(editor.toScreen(p(50, 30)), editor.toScreen(p(50, 330)));
        editor.select(["a"]);
        editor.remove();
        expect(els()).toHaveLength(2);
        editor.undo();
        expect(el("a").y).toBe(300);
        editor.undo();
        expect(el("a").y).toBe(0);
        editor.redo();
        expect(el("a").y).toBe(300);
        editor.select(["a"]);
        editor.nudge(5, 0);
        expect(editor.getState().canRedo).toBe(false);
    });

    it("counts a slider drag as one step", () => {
        editor.select(["a"]);
        for (const opacity of [90, 70, 50]) editor.setStyle({ opacity });
        expect(el("a").opacity).toBe(50);
        editor.undo();
        expect(el("a").opacity).toBe(100);
    });

    it("aligns and spaces out", () => {
        editor.select(["b"]);
        editor.nudge(-60, 40);
        editor.selectAll();
        editor.align("top");
        expect(els().map((e) => e.y)).toEqual([0, 0, 0]);
        editor.distribute("x");
        expect(els().map((e) => e.x)).toEqual([0, 200, 400]);
    });
});

describe("view", () => {
    it("zooms around the pointer and pans with the hand", () => {
        const at = p(120, 80);
        const before = editor.toWorld(at);
        editor.zoomBy(2, at);
        expect(editor.toWorld(at)).toEqual(before);
        use("hand");
        drag(p(0, 0), p(30, 10));
        expect(editor.toWorld(p(at.x + 30, at.y + 10)).x).toBeCloseTo(before.x);
        editor.zoomTo(1000);
        expect(editor.getState().view.zoom).toBe(8);
    });

    it("fits the drawing on screen", () => {
        editor.setSize(500, 400);
        editor.load([box("a", 1000, 1000, 2000, 300)]);
        const b = elementBounds(el("a"));
        const tl = editor.toScreen(b);
        const br = editor.toScreen(p(b.x + b.w, b.y + b.h));
        expect(tl.x).toBeGreaterThan(0);
        expect(br.x).toBeLessThan(500);
    });

    it("tells listeners about changes", () => {
        const listener = vi.fn();
        const stop = editor.subscribe(listener);
        editor.zoomBy(1.2);
        stop();
        editor.zoomBy(1.2);
        expect(listener).toHaveBeenCalledTimes(1);
    });
});
