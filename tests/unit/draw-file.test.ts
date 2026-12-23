import { describe, expect, it } from "vitest";
import { DEFAULT_STYLE, type DrawElement } from "@/lib/draw/elements";
import { parseDrawing, serializeDrawing } from "@/lib/draw/file";
import { drawingToSvg, textColour } from "@/lib/draw/render";
import { hachureLines, sketch } from "@/lib/draw/sketch";
import { fitText, wrapText, type Measure } from "@/lib/draw/text";

const measure: Measure = (text, size) => text.length * size * 0.5;
const base = { ...DEFAULT_STYLE, x: 10, y: 20, w: 100, h: 60, angle: 0, seed: 7 };
const PNG = "data:image/png;base64,iVBORw0KGgo=";
const every: DrawElement[] = [
    { ...base, id: "r", type: "rectangle", w: 160, fill: "#ffc9c9", text: "A < B & C" },
    { ...base, id: "d", type: "diamond", fill: "#a5d8ff", fillStyle: "hachure", strokeStyle: "dashed" },
    { ...base, id: "e", type: "ellipse", angle: 0.5, roughness: 0 },
    { ...base, id: "a", type: "arrow", x: 116, points: [{ x: 0, y: 0 }, { x: 80, y: 40 }], route: "curved" },
    { ...base, id: "l", type: "line", points: [{ x: 0, y: 0 }, { x: 80, y: 40 }], startHead: "dot", endHead: "triangle" },
    { ...base, id: "p", type: "pen", points: [{ x: 0, y: 0 }, { x: 5, y: 9 }, { x: 20, y: 4 }] },
    { ...base, id: "t", type: "text", text: "Hi" },
    { ...base, id: "i", type: "image", src: PNG },
];
const file = (elements: unknown[]) => JSON.stringify({ type: "web-utils-drawing", version: 1, elements });

describe("drawing files", () => {
    it("reads back what it saved", () => {
        expect(parseDrawing(serializeDrawing(every))).toEqual(every);
    });

    it("rejects other files with a clear message", () => {
        expect(() => parseDrawing("hello")).toThrow("isn't valid JSON");
        expect(() => parseDrawing("null")).toThrow("not a Web Utils drawing");
        expect(() => parseDrawing('{"elements":[]}')).toThrow("not a Web Utils drawing");
        expect(() => parseDrawing(file([{ type: "nope" }]))).toThrow("Nothing in this drawing");
    });

    it("repairs damaged values and drops what cannot be drawn", () => {
        const [el, ...rest] = parseDrawing(
            file([
                { type: "rectangle", id: "x", x: "left", w: -5, opacity: 900, font: "comic", stroke: 'red" onload="alert(1)', fill: "url(#x)" },
                { type: "arrow", points: [{ x: 1, y: 1 }] },
                { type: "image", src: "https://example.com/track.png" },
                { type: "image", src: "javascript:alert(1)" },
                null,
            ]),
        );
        expect(rest).toEqual([]);
        expect(el).toMatchObject({ x: 0, w: 0, opacity: 100, font: "hand", stroke: "ink", fill: "none" });
    });

    it("gives repeated ids new ones and unties arrows from missing shapes", () => {
        const out = parseDrawing(file([every[0], every[0], { ...every[3], startId: "gone", endId: "r" }]));
        expect(new Set(out.map((el) => el.id)).size).toBe(3);
        expect(out[2]).toMatchObject({ startId: undefined, endId: "r" });
    });
});

describe("rendering", () => {
    const fonts = { hand: '"Hand", cursive', sans: "sans-serif", mono: "monospace" };

    it("writes every element to SVG with escaped text and no broken numbers", () => {
        const svg = drawingToSvg(every, { theme: "light", fonts, measure, background: true });
        expect(svg.match(/<g /g)).toHaveLength(every.length);
        expect(svg).toContain("A &#60; B &#38; C");
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        expect(svg).toContain('stroke-dasharray="');
        expect(svg).toContain(PNG);
        expect(drawingToSvg([], { theme: "dark", fonts, measure, background: false })).toContain("<svg");
    });

    it("draws the same wobble every time and stays clean at roughness 0", () => {
        expect(sketch(every[0])).toEqual(sketch(every[0]));
        expect(sketch({ ...every[0], seed: 8 }).stroke).not.toBe(sketch(every[0]).stroke);
        expect(sketch({ ...every[1], roughness: 0 }).stroke).toBe("M50 0L100 30L50 60L0 30Z");
    });

    it("never produces broken paths for tiny or flat elements", () => {
        for (const el of every) {
            const tiny = { ...el, w: 0, h: 0, points: el.points?.map(() => ({ x: 0, y: 0 })) };
            expect(JSON.stringify(sketch(tiny)), el.type).not.toMatch(/NaN|Infinity|null/);
        }
    });

    it("keeps hachure lines inside the shape", () => {
        const lines = hachureLines([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }, { x: 0, y: 50 }], 8);
        expect(lines.length).toBeGreaterThan(5);
        for (const p of lines.flat()) {
            expect(p.x).toBeGreaterThan(-0.01);
            expect(p.x).toBeLessThan(50.01);
        }
    });

    it("keeps labels readable on light fills in dark mode", () => {
        expect(textColour(every[0], "dark")).toBe("#1e1e1e");
        expect(textColour({ ...every[0], fill: "none" }, "dark")).toBe("#ececf1");
        expect(textColour({ ...every[0], stroke: "#e03131" }, "dark")).toBe("#e03131");
    });
});

describe("text layout", () => {
    const width = (line: string) => line.length;

    it("wraps words, splits long ones and keeps blank lines", () => {
        expect(wrapText("one two three", 7, width)).toEqual(["one two", "three"]);
        expect(wrapText("abcdefghij", 4, width)).toEqual(["abcd", "efgh", "ij"]);
        expect(wrapText("a\n\nb", 10, width)).toEqual(["a", "", "b"]);
        expect(wrapText("👍👍👍", 0.5, () => 1)).toEqual(["👍", "👍", "👍"]);
    });

    it("grows text away from its aligned side", () => {
        const t = { ...base, id: "t", type: "text" as const, text: "wider text", w: 50, x: 0 };
        expect(fitText({ ...t, align: "left" }, measure).x).toBe(0);
        expect(fitText({ ...t, align: "right" }, measure).x).toBe(-50);
    });
});
