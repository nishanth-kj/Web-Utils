import { afterEach, describe, expect, it, vi } from "vitest";
import { drawName, trimmedPng } from "@/lib/signature";

/** A canvas whose only ink is the given pixels. */
function canvasWith(width: number, height: number, ink: [number, number][]): HTMLCanvasElement {
    const data = new Uint8ClampedArray(width * height * 4);
    for (const [x, y] of ink) data[(y * width + x) * 4 + 3] = 255;
    return { width, height, getContext: () => ({ getImageData: () => ({ data }) }) } as unknown as HTMLCanvasElement;
}

afterEach(() => vi.unstubAllGlobals());

describe("signature", () => {
    it("crops to the ink with room around it", async () => {
        const drawImage = vi.fn();
        const out = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob: (done: (blob: Blob) => void) => done(new Blob(["png"])) };
        vi.stubGlobal("document", { createElement: () => out });
        const source = canvasWith(100, 60, [[20, 30], [50, 40]]);
        expect(await trimmedPng(source)).toBeInstanceOf(Blob);
        expect([out.width, out.height]).toEqual([54, 34]);
        expect(drawImage).toHaveBeenCalledWith(source, 8, 18, 54, 34, 0, 0, 54, 34);
    });

    it("returns nothing for an empty pad", async () => {
        expect(await trimmedPng(canvasWith(20, 20, []))).toBeNull();
    });

    it("shrinks a long name until it fits", () => {
        const ctx = { font: "", clearRect: vi.fn(), fillText: vi.fn(), measureText: (text: string) => ({ width: text.length * parseInt(ctx.font) * 0.5 }) };
        const canvas = { width: 480, height: 100, getContext: () => ctx } as unknown as HTMLCanvasElement;
        drawName(canvas, "x".repeat(20), "serif", "#000");
        expect(ctx.font).toBe("40px serif");
        expect(ctx.fillText).toHaveBeenCalledWith("x".repeat(20), 240, 50);
    });
});
