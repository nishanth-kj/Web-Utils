import { degrees, PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { addPageNumbers, cropPdf } from "@/lib/pdf/more";
import { batesNumber, nUp, resizePages, splitSpreads } from "@/lib/pdf/tools";

/** A 300 × 500 page turned by `angle`, with its origin at (40, 60) and 20 points cropped off every side. */
async function awkward(angle: number): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const page = doc.addPage([300, 500]);
    page.setMediaBox(40, 60, 300, 500);
    page.setCropBox(60, 80, 260, 460);
    page.setRotation(degrees(angle));
    page.drawText("BODY", { x: 150, y: 300, size: 10 });
    return doc.save();
}

/** Where text shows on the displayed page, in fractions from the top left, and whether it reads left to right. */
async function locate(bytes: Uint8Array, text: string, pageNumber = 1) {
    const doc = await getDocument({ data: bytes.slice(), useSystemFonts: false, verbosity: 0 }).promise;
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const item = (await page.getTextContent()).items.find((it) => "str" in it && it.str.includes(text));
    if (!item || !("str" in item)) return null;
    const [a, b, , , x, y] = item.transform;
    const v = viewport.transform;
    return { x: (v[0] * x + v[2] * y + v[4]) / viewport.width, y: (v[1] * x + v[3] * y + v[5]) / viewport.height, level: Math.abs(v[1] * a + v[3] * b) < 1e-6 && v[0] * a + v[2] * b > 0 };
}
const file = async (angle: number) => [{ name: "a.pdf", type: "application/pdf", bytes: await awkward(angle) }];

describe.each([0, 90, 180, 270])("pages turned %i degrees with an offset crop", (angle) => {
    it("numbers pages upright at the visible bottom", async () => {
        const at = await locate((await addPageNumbers(await file(angle), { format: "No {n}", position: "bottom-center" })).files![0].bytes, "No 1");
        expect(at?.level).toBe(true);
        expect(at!.x).toBeGreaterThan(0.4);
        expect(at!.x).toBeLessThan(0.5);
        expect(at!.y).toBeGreaterThan(0.85);
        expect(at!.y).toBeLessThan(1);
    });

    it("stamps the chosen corner", async () => {
        const at = await locate((await batesNumber(await file(angle), { prefix: "X", position: "top-left" })).files![0].bytes, "X000001");
        expect(at?.level).toBe(true);
        expect(at!.x).toBeLessThan(0.15);
        expect(at!.y).toBeLessThan(0.15);
    });

    it("keeps the look of the page when resizing and placing on sheets", async () => {
        const before = await locate(await awkward(angle), "BODY");
        const resized = (await resizePages(await file(angle), { size: "a4", orientation: "auto" })).files![0].bytes;
        const after = await locate(resized, "BODY");
        // Centred on the new sheet, so compare the distance from the middle.
        expect(Math.sign(after!.x - 0.5)).toBe(Math.sign(before!.x - 0.5));
        expect(Math.sign(after!.y - 0.5)).toBe(Math.sign(before!.y - 0.5));
        expect(after!.level).toBe(before!.level);
        expect((await locate((await nUp(await file(angle), { perSheet: "2" })).files![0].bytes, "BODY"))!.x).toBeLessThan(0.5);
    });

    it("crops the edge the reader sees", async () => {
        const before = await locate(await awkward(angle), "BODY");
        const out = (await cropPdf(await file(angle), { top: "10", right: "0", bottom: "0", left: "0", unit: "%" })).files![0].bytes;
        const after = await locate(out, "BODY");
        expect(after!.y).toBeCloseTo((before!.y - 0.1) / 0.9, 3);
        expect(after!.x).toBeCloseTo(before!.x, 3);
    });

    it("splits a spread into its visible left and right halves", async () => {
        const before = await locate(await awkward(angle), "BODY");
        const out = (await splitSpreads(await file(angle), {})).files![0].bytes;
        const shown = before!.x < 0.5 ? 1 : 2;
        const after = await locate(out, "BODY", shown);
        expect(after!.x).toBeCloseTo(shown === 1 ? before!.x * 2 : before!.x * 2 - 1, 3);
    });
});
