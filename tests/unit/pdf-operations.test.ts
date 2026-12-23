import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { TOOLBOX_CATALOG } from "@/lib/catalog/categories";
import { protectPdf } from "@/lib/pdf/edit";
import { openAsPdf, openKind, PasswordNeededError } from "@/lib/pdf/open";
import { defaultFields, PDF_GROUPS, PDF_OPERATIONS, pdfOperation } from "@/lib/pdf/operations";

async function samplePdf(pages = 3): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < pages; i++) doc.addPage([300, 400]).drawText(`Page number ${i + 1}`, { x: 40, y: 300, size: 14, font });
    return doc.save();
}

const redirects = readFileSync(join(process.cwd(), "public/_redirects"), "utf8")
    .split(/\r?\n/)
    .filter((line) => line.startsWith("/"))
    .map((line) => line.split(/\s+/))
    .filter(([, to]) => to.startsWith("/pdf-editor"));

describe("pdf editor operations", () => {
    it("has unique ids, known groups and something to run", () => {
        const ids = PDF_OPERATIONS.map((op) => op.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const op of PDF_OPERATIONS) {
            expect(PDF_GROUPS, op.id).toContain(op.group);
            expect(Boolean(op.run), op.id).toBe(op.kind !== "panel");
            for (const field of op.fields ?? []) {
                if (field.type === "select") expect(field.options?.map((o) => o.value), `${op.id}.${field.id}`).toContain(field.defaultValue);
            }
        }
    });

    it("is the only PDF tool in the catalog", () => {
        expect(TOOLBOX_CATALOG.filter((entry) => entry.category === "pdf" || /pdf/.test(entry.slug)).map((entry) => entry.slug)).toEqual(["pdf-editor"]);
    });

    it("redirects every removed route to an operation that exists", () => {
        expect(redirects.length).toBe(91);
        for (const [from, to, status] of redirects) {
            expect(existsSync(join(process.cwd(), "app", from)), from).toBe(false);
            const url = new URL(to, "https://example.com");
            expect(url.pathname).toBe("/pdf-editor");
            expect(status).toBe("301");
            const tool = url.searchParams.get("tool");
            if (tool) expect(pdfOperation(tool), from).toBeTruthy();
        }
    });

    // Operations that need no canvas, second file, outline, form or typed value.
    const headless = ["insert-blank", "remove-blank", "resize", "crop", "margins", "split-spreads", "n-up", "booklet", "header-footer", "page-numbers", "bates", "date-stamp", "watermark", "bookmarks", "metadata", "remove-metadata", "compress", "split", "to-text", "structure", "dimensions", "words", "accessibility", "size", "fonts", "colors", "form-fields", "annotations", "links", "version", "labels"];
    it.each(headless)("runs %s with its default options", async (id) => {
        const op = pdfOperation(id)!;
        const result = await op.run!([{ name: "sample.pdf", type: "application/pdf", bytes: await samplePdf() }], defaultFields(op));
        expect(result.text || result.files?.length).toBeTruthy();
        for (const file of result.files ?? []) {
            if (file.mime === "application/pdf") expect((await PDFDocument.load(file.bytes)).getPageCount()).toBeGreaterThan(0);
        }
    });

    it("splits into one PDF per page", async () => {
        const result = await pdfOperation("split")!.run!([{ name: "a.pdf", bytes: await samplePdf(3) }], { by: "page" });
        expect(result.files).toHaveLength(3);
    });

    it("merges added files after the open document", async () => {
        const result = await pdfOperation("merge")!.run!([{ name: "a.pdf", bytes: await samplePdf(2) }, { name: "b.pdf", bytes: await samplePdf(1) }], {});
        expect((await PDFDocument.load(result.files![0].bytes)).getPageCount()).toBe(3);
    });

    it("makes label sheets with or without an open document", async () => {
        const op = pdfOperation("labels")!;
        const alone = await op.run!([], defaultFields(op));
        expect((await PDFDocument.load(alone.files![0].bytes)).getPageCount()).toBe(1);
        const added = await op.run!([{ name: "a.pdf", bytes: await samplePdf(2) }], defaultFields(op));
        expect((await PDFDocument.load(added.files![0].bytes)).getPageCount()).toBe(3);
    });
});

describe("opening files as a PDF", () => {
    it("recognises files by extension, then by type", () => {
        expect(openKind({ name: "a.PDF" })).toBe("pdf");
        expect(openKind({ name: "notes.md", type: "" })).toBe("text");
        expect(openKind({ name: "photo", type: "image/jpeg" })).toBe("image");
        expect(() => openKind({ name: "song.mp3", type: "audio/mpeg" })).toThrow(/cannot be opened/);
    });

    it("returns a single PDF untouched and joins several", async () => {
        const one = await samplePdf(1);
        expect((await openAsPdf([{ name: "a.pdf", bytes: one }])).bytes).toBe(one);
        const joined = await openAsPdf([{ name: "a.pdf", bytes: one }, { name: "b.pdf", bytes: await samplePdf(1) }]);
        expect((await PDFDocument.load(joined.bytes)).getPageCount()).toBe(2);
    });

    it("asks for a password, rejects a wrong one and opens with the right one", async () => {
        const locked = (await protectPdf([{ name: "a.pdf", bytes: await samplePdf(2) }], { password: "secret1" })).files![0];
        await expect(openAsPdf([locked])).rejects.toBeInstanceOf(PasswordNeededError);
        await expect(openAsPdf([locked], undefined, "wrong")).rejects.toBeInstanceOf(PasswordNeededError);
        const opened = await openAsPdf([locked], undefined, "secret1");
        expect((await PDFDocument.load(opened.bytes)).getPageCount()).toBe(2);
    });

    it("rejects empty and corrupt PDFs", async () => {
        await expect(openAsPdf([])).rejects.toThrow(/Choose a file/);
        await expect(openAsPdf([{ name: "a.pdf", bytes: new Uint8Array() }])).rejects.toThrow(/empty/);
        await expect(openAsPdf([{ name: "a.pdf", bytes: new TextEncoder().encode("not a pdf") }])).rejects.toThrow(/not a readable PDF/);
    });
});
