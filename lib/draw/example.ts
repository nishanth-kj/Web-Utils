import { DEFAULT_STYLE, newSeed, type DrawElement } from "@/lib/draw/elements";
import { updateConnectors } from "@/lib/draw/geometry";

/** A small flowchart to start from. */
export function exampleDrawing(): DrawElement[] {
    const base = { ...DEFAULT_STYLE, angle: 0 };
    const shape = (id: string, type: DrawElement["type"], text: string, x: number, y: number, w: number, h: number, fill: string): DrawElement => ({
        ...base, id, type, text, x, y, w, h, fill, seed: newSeed(),
    });
    const arrow = (id: string, startId: string, endId: string): DrawElement => ({
        ...base, id, type: "arrow", x: 0, y: 0, w: 1, h: 1, points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], startId, endId, seed: newSeed(),
    });
    const note = (id: string, text: string, x: number, y: number): DrawElement => ({
        ...base, id, type: "text", text, x, y, w: 40, h: 26, align: "left", seed: newSeed(),
    });
    return updateConnectors([
        shape("start", "ellipse", "Have an idea", 0, 0, 180, 90, "#b2f2bb"),
        shape("sketch", "rectangle", "Sketch it", 270, 0, 170, 90, "#a5d8ff"),
        shape("check", "diamond", "Clear?", 530, -25, 170, 140, "#ffec99"),
        shape("share", "rectangle", "Share it", 790, 0, 170, 90, "#ffc9c9"),
        arrow("a1", "start", "sketch"),
        arrow("a2", "sketch", "check"),
        arrow("a3", "check", "share"),
        note("yes", "yes", 730, 8),
    ]);
}
