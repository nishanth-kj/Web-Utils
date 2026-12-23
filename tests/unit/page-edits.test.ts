import { degrees, PDFDocument, PDFName } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { arrangePages, placeText, type TextItem } from "@/lib/pdf/page-edits";

/** Pages 100, 200, 300… points wide, so order can be read back from the widths. */
async function sample(count: number, rotation = 0): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    doc.setTitle("Report");
    for (let i = 1; i <= count; i++) doc.addPage([i * 100, 500]).setRotation(degrees(rotation));
    return doc.save();
}
const widths = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth());
const keep = (...order: number[]) => order.map((index) => ({ index, rotate: 0 }));

/** Direction and position of the first text in page space, as a PDF reader sees it: [a, b, c, d, x, y]. */
async function textMatrix(bytes: Uint8Array): Promise<number[]> {
    const page = await (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise).getPage(1);
    const [item] = (await page.getTextContent()).items;
    if (!("transform" in item)) throw new Error("No text found.");
    const size = Math.hypot(item.transform[0], item.transform[1]);
    return item.transform.map((n: number, i: number) => (i < 4 ? n / size : n));
}

describe("arrangePages", () => {
    it("reorders in place and keeps metadata", async () => {
        const out = await arrangePages(await sample(3), keep(2, 0, 1));
        expect(await widths(out)).toEqual([300, 100, 200]);
        expect((await PDFDocument.load(out)).getTitle()).toBe("Report");
    });

    it("rotates only the chosen pages, wrapping past a full turn", async () => {
        const out = await arrangePages(await sample(2, 270), [{ index: 0, rotate: 90 }, { index: 1, rotate: -90 }]);
        expect((await PDFDocument.load(out)).getPages().map((p) => p.getRotation().angle)).toEqual([0, 180]);
    });

    it("duplicates and drops pages", async () => {
        expect(await widths(await arrangePages(await sample(2), keep(0, 0, 1)))).toEqual([100, 100, 200]);
        const dropped = await arrangePages(await sample(3), keep(0, 2));
        expect(await widths(dropped)).toEqual([100, 300]);
        expect((await PDFDocument.load(dropped)).getTitle()).toBe("Report");
    });

    it("keeps attributes inherited from the page tree when pages move", async () => {
        const doc = await PDFDocument.load(await sample(2));
        const box = doc.getPage(0).node.get(PDFName.of("MediaBox"))!;
        for (const page of doc.getPages()) page.node.delete(PDFName.of("MediaBox"));
        doc.catalog.Pages().set(PDFName.of("MediaBox"), box);
        expect(await widths(await arrangePages(await doc.save(), keep(1, 0)))).toEqual([100, 100]);
    });

    it("rejects empty plans and unknown pages", async () => {
        await expect(arrangePages(await sample(1), [])).rejects.toThrow(/at least one page/);
        await expect(arrangePages(await sample(1), keep(4))).rejects.toThrow(/between 1 and 1/);
    });
});

describe("placeText", () => {
    const item: TextItem = { id: "a", page: 0, x: 10, y: 20, text: "Hi" };
    const style = { font: "sans", size: 20, color: "#ff0000" } as const;

    // Page 100 × 500, baseline 17 points below the top of the text.
    it.each([
        [0, [1, 0], [10, 383]],
        [90, [0, 1], [37, 50]],
        [180, [-1, 0], [90, 117]],
        [270, [0, -1], [63, 450]],
    ])("lands where it was placed on a page rotated %i degrees", async (rotation, direction, position) => {
        const m = await textMatrix(await placeText(await sample(1, rotation as number), [item], style));
        expect(m[0]).toBeCloseTo((direction as number[])[0]);
        expect(m[1]).toBeCloseTo((direction as number[])[1]);
        expect(m[4]).toBeCloseTo((position as number[])[0]);
        expect(m[5]).toBeCloseTo((position as number[])[1]);
    });

    it("measures from the crop box", async () => {
        const doc = await PDFDocument.load(await sample(1));
        doc.getPage(0).setCropBox(20, 100, 50, 200);
        const m = await textMatrix(await placeText(await doc.save(), [item], style));
        expect([m[4], m[5]]).toEqual([25, 243]);
    });

    it("names characters the built-in fonts cannot draw", async () => {
        await expect(placeText(await sample(1), [{ ...item, text: "नमस्ते" }], style)).rejects.toThrow(/built-in PDF fonts/);
        await expect(placeText(await sample(1), [{ ...item, text: "Café – €5" }], style)).resolves.toBeInstanceOf(Uint8Array);
    });

    it("rejects missing text and bad styles", async () => {
        await expect(placeText(await sample(1), [{ ...item, text: "  " }], style)).rejects.toThrow(/place some text/);
        await expect(placeText(await sample(1), [item], { ...style, color: "red" })).rejects.toThrow(/colour/);
        await expect(placeText(await sample(1), [item], { ...style, size: 0 })).rejects.toThrow(/size/);
    });
});
