import { degrees, PDFArray, PDFDict, PDFDocument, PDFName, PDFString, StandardFonts } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { exportFormData, flattenForm, insertPages, attachFiles, pageBackground, removeAttachments, replacePages, setPageLabels } from "@/lib/pdf/extras";
import { applyMarks, linkAddress, markBox, moveMark, type Mark } from "@/lib/pdf/markup";
import { replaceText } from "@/lib/pdf/page-edits";
import { pageLines, sampleColors, snapToText, type PageLine, type TextRun } from "@/lib/pdf/page-text";
import { extractAttachments } from "@/lib/pdf/tools";

const PDF = "application/pdf";
async function sample(count = 1, angle = 0): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= count; i++) {
        const page = doc.addPage([200 + i, 400]);
        page.setRotation(degrees(angle));
        page.drawText(`Line ${i}`, { x: 20, y: 300, size: 12, font });
    }
    return doc.save();
}
const file = (bytes: Uint8Array, name = "a.pdf") => ({ name, bytes, type: PDF });
const mark = (over: Partial<Mark>): Mark => ({ id: "m", page: 0, kind: "rect", points: [[10, 20], [60, 40]], color: "#ff0000", width: 2, opacity: 1, ...over });
const annots = async (bytes: Uint8Array) => {
    const doc = await PDFDocument.load(bytes);
    const list = doc.getPage(0).node.lookupMaybe(PDFName.of("Annots"), PDFArray);
    return (list?.asArray() ?? []).map((ref) => doc.context.lookup(ref, PDFDict));
};
async function words(bytes: Uint8Array): Promise<string> {
    const page = await (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise).getPage(1);
    return (await page.getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join(" ");
}

describe("markup", () => {
    it.each(["highlight", "underline", "strike", "pen", "line", "arrow", "rect", "ellipse", "cover"] as const)("draws %s on upright and rotated pages", async (kind) => {
        for (const angle of [0, 90]) {
            const before = await sample(1, angle);
            const after = await applyMarks(before, [mark({ kind, fill: true })]);
            expect(after.length).toBeGreaterThan(before.length);
            expect((await PDFDocument.load(after)).getPageCount()).toBe(1);
        }
    });

    it("adds a note that readers can open", async () => {
        const [note] = await annots(await applyMarks(await sample(), [mark({ kind: "note", text: "Prüfen ✓" })]));
        expect(note.get(PDFName.of("Subtype"))?.toString()).toBe("/Text");
        expect((note.lookup(PDFName.of("Contents")) as PDFString).decodeText()).toBe("Prüfen ✓");
        await expect(applyMarks(await sample(), [mark({ kind: "note", text: " " })])).rejects.toThrow(/Write something/);
    });

    it("puts links where they were drawn, on rotated pages too", async () => {
        const rect = async (angle: number) => {
            const [link] = await annots(await applyMarks(await sample(1, angle), [mark({ kind: "link", text: "example.com/a(b)" })]));
            expect(link.lookup(PDFName.of("A"), PDFDict).lookup(PDFName.of("URI"), PDFString).asString()).toMatch(/^https:\/\/example\.com\/a/);
            return link.lookup(PDFName.of("Rect"), PDFArray).asRectangle();
        };
        const upright = await rect(0);
        expect([upright.x, upright.y, upright.width, upright.height].map((n) => Math.round(n * 10) / 10)).toEqual([20.1, 240, 100.5, 80]);
        // Turned clockwise, the displayed page is 400 wide and 201 high.
        const turned = await rect(90);
        expect([turned.x, turned.y, turned.width, turned.height].map((n) => Math.round(n * 10) / 10)).toEqual([40.2, 40, 40.2, 200]);
    });

    it("refuses script and file links", () => {
        expect(linkAddress("a@b.co")).toBe("mailto:a@b.co");
        for (const bad of ["javascript:alert(1)", "file:///etc/passwd", ""]) expect(() => linkAddress(bad)).toThrow();
    });

    it("creates fields that can be read back, with unique names", async () => {
        const bytes = await applyMarks(await sample(), [mark({ kind: "textfield", text: "Name" }), mark({ kind: "textfield", text: "Name" }), mark({ kind: "checkbox", text: "Agree" }), mark({ kind: "dropdown", text: "Size", options: "S\nM" })]);
        const form = (await PDFDocument.load(bytes)).getForm();
        expect(form.getFields().map((f) => f.getName())).toEqual(["Name", "Name 2", "Agree", "Size"]);
        expect(form.getDropdown("Size").getOptions()).toEqual(["S", "M"]);
        expect(JSON.parse((await exportFormData([file(bytes)], { format: "json" })).text!)).toMatchObject({ Name: "", Agree: false });
        expect((await PDFDocument.load((await flattenForm([file(bytes)])).files![0].bytes)).getForm().getFields()).toHaveLength(0);
        await expect(applyMarks(await sample(), [mark({ kind: "dropdown", text: "Size" })])).rejects.toThrow(/choices/);
        await expect(applyMarks(await sample(1, 90), [mark({ kind: "textfield" })])).rejects.toThrow(/rotated/);
    });

    it("measures and moves marks", () => {
        const moved = moveMark(mark({ boxes: [{ x: 1, y: 2, w: 3, h: 4 }, { x: 5, y: 8, w: 1, h: 1 }] }), 10, 10);
        expect(markBox(moved)).toEqual({ x: 11, y: 12, w: 5, h: 7 });
        expect(moved.points[0]).toEqual([20, 30]);
    });
});

describe("text on the page", () => {
    const run = (str: string, x: number, y: number, width: number, fontName = "f1"): TextRun => ({ str, transform: [10, 0, 0, 10, x, y], width, fontName });
    const view = { transform: [1, 0, 0, -1, 0, 100], width: 200, height: 100 };

    it("joins runs on a line and reads the font style", () => {
        const lines = pageLines([run("Hello", 10, 80, 25), run("world", 38, 80, 25), run("Next", 10, 60, 20, "f2"), run("Far", 150, 60, 20, "f2")], view, (name) => ({ name: name === "f1" ? "ABC+Arial-BoldItalicMT" : "TimesNewRoman" }));
        expect(lines.map((l) => l.text)).toEqual(["Hello world", "Next", "Far"]);
        expect(lines[0]).toMatchObject({ font: "sans", bold: true, italic: true, size: 10, x: 5, baseline: 20 });
        expect(lines[1]).toMatchObject({ font: "serif", bold: false });
    });

    it("keeps only the replacement when a line is drawn over an older one", () => {
        expect(pageLines([run("Old words", 10, 80, 45), run("New", 10, 80, 15, "f2"), run("Below", 10, 66, 25)], view, () => ({})).map((l) => l.text)).toEqual(["New", "Below"]);
    });

    it("leaves out sideways text", () => {
        expect(pageLines([{ ...run("Up", 10, 10, 10), transform: [0, 10, -10, 0, 10, 10] }], view, () => ({}))).toEqual([]);
    });

    it("snaps a drag to words like a text selection", () => {
        const line = (y: number): PageLine => ({ text: "x", x: 10, y, w: 80, h: 4, baseline: y + 3, size: 10, font: "sans", bold: false, italic: false });
        const lines = [line(10), line(20), line(30)];
        expect(snapToText(lines, [30, 12], [50, 12.5])).toEqual([{ x: 30, y: 10, w: 20, h: 4 }]);
        expect(snapToText(lines, [50, 32], [40, 12]).map((b) => [b.x, b.w])).toEqual([[40, 50], [10, 80], [10, 40]]);
        expect(snapToText(lines, [0, 60], [90, 70])).toEqual([]);
    });

    it("finds the paper and ink colours", () => {
        const px = (r: number, g: number, b: number, n: number) => Array.from({ length: n }, () => [r, g, b, 255]).flat();
        expect(sampleColors(new Uint8ClampedArray([...px(255, 255, 240, 20), ...px(120, 120, 120, 4), ...px(16, 32, 48, 3)]))).toEqual({ background: "#fffff0", ink: "#102030", blank: false });
        expect(sampleColors(new Uint8ClampedArray(px(255, 255, 255, 20))).blank).toBe(true);
    });

    it("draws replacement words on the old baseline", async () => {
        const line = { x: 10, y: 22, w: 20, h: 4, baseline: 25 };
        const style = { font: "sans", size: 12, color: "#000000", bold: true } as const;
        const out = await replaceText(await sample(), [{ ...line, id: "a", page: 0, original: "Line 1", text: "Changed", background: "#ffffff", style }]);
        expect(await words(out)).toContain("Changed");
        await expect(replaceText(await sample(), [{ ...line, id: "a", page: 0, original: "", text: "日本", background: "#ffffff", style }])).rejects.toThrow(/built-in PDF fonts/);
    });
});

describe("document extras", () => {
    const widths = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth());

    it("inserts and replaces pages", async () => {
        const other = await PDFDocument.create();
        other.addPage([50, 50]);
        const extra = await other.save();
        expect(await widths(await insertPages(file(await sample(2)), extra, 1))).toEqual([201, 50, 202]);
        expect(await widths((await replacePages([file(await sample(3)), file(extra, "b.pdf")], { pages: "2" })).files![0].bytes)).toEqual([201, 50, 203]);
        await expect(insertPages(file(await sample(2)), extra, 5)).rejects.toThrow(/from 0/);
        await expect(replacePages([file(await sample(3)), file(extra, "b.pdf")], { pages: "1-2" })).rejects.toThrow(/has 1 pages/);
    });

    it("sets page labels that pdf.js reads back", async () => {
        const out = await setPageLabels([file(await sample(4))], { ranges: "1 | roman\n3 | decimal | A- | 5" });
        expect(await (await getDocument({ data: out.files![0].bytes.slice(), verbosity: 0 }).promise).getPageLabels()).toEqual(["i", "ii", "A-5", "A-6"]);
        await expect(setPageLabels([file(await sample(1))], { ranges: "9 | roman" })).rejects.toThrow(/from 1 to 1/);
    });

    it("keeps the text when a background goes behind it", async () => {
        expect(await words((await pageBackground([file(await sample())], { color: "#ffeecc" })).files![0].bytes)).toContain("Line 1");
    });

    it("attaches files and really removes them", async () => {
        const secret = new TextEncoder().encode("attached-secret");
        const attached = (await attachFiles([file(await sample()), { name: "note.txt", type: "text/plain", bytes: secret }])).files![0];
        const back = await extractAttachments([attached]);
        expect(new TextDecoder().decode(back.files![0].bytes)).toBe("attached-secret");
        const clean = (await removeAttachments([attached])).files![0];
        expect((await extractAttachments([clean])).files).toBeUndefined();
        expect((await PDFDocument.load(clean.bytes)).context.enumerateIndirectObjects().some(([, o]) => o.toString().includes("EmbeddedFile"))).toBe(false);
    });
});
