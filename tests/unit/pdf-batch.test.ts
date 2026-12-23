import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { canBatch, runOnFile, uniqueNames, zipResults } from "@/lib/pdf/batch";
import { protectPdf } from "@/lib/pdf/edit";
import { defaultFields, pdfOperation } from "@/lib/pdf/operations";

async function pdf(pages = 2): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
    return doc.save();
}
const numbers = pdfOperation("page-numbers")!;

describe("batch", () => {
    it("runs a tool on a file and returns what it made", async () => {
        const row = await runOnFile(numbers, { name: "a.pdf", bytes: await pdf() }, defaultFields(numbers));
        expect(row).toMatchObject({ ok: true });
        expect(row.files).toHaveLength(1);
        expect((await PDFDocument.load(row.files[0].bytes)).getPageCount()).toBe(2);
    });

    it("turns a report into a text file", async () => {
        const op = pdfOperation("structure")!;
        const row = await runOnFile(op, { name: "a.pdf", bytes: await pdf() }, defaultFields(op));
        expect(row.files[0].name).toBe("a-structure.txt");
    });

    it("reports broken and locked files instead of stopping", async () => {
        const fields = defaultFields(numbers);
        expect((await runOnFile(numbers, { name: "bad.pdf", bytes: new Uint8Array([1, 2, 3]) }, fields)).ok).toBe(false);
        const locked = (await protectPdf([{ name: "l.pdf", type: "application/pdf", bytes: await pdf() }], { password: "secret12" })).files![0].bytes;
        expect(await runOnFile(numbers, { name: "l.pdf", bytes: locked.slice() }, fields)).toMatchObject({ ok: false, message: "This file needs a password." });
        expect(await runOnFile(numbers, { name: "l.pdf", bytes: locked.slice() }, fields, [], "wrong")).toMatchObject({ ok: false, message: "The password does not open this file." });
        expect((await runOnFile(numbers, { name: "l.pdf", bytes: locked.slice() }, fields, [], "secret12")).ok).toBe(true);
    });

    it("leaves out tools that draw on the page or start a document", () => {
        expect(["text", "edit-text", "labels", "pages"].map((id) => canBatch(pdfOperation(id)!))).toEqual([false, false, false, false]);
    });

    it("keeps every result when names repeat", async () => {
        expect(uniqueNames([{ name: "a.pdf" }, { name: "A.pdf" }, { name: "a.pdf" }, { name: "b" }]).map((f) => f.name)).toEqual(["a.pdf", "A (2).pdf", "a (3).pdf", "b"]);
        const zip = unzipSync(await zipResults([{ name: "a.pdf", bytes: new Uint8Array([1]) }, { name: "a.pdf", bytes: new Uint8Array([2]) }]));
        expect(Object.keys(zip)).toEqual(["a.pdf", "a (2).pdf"]);
    });
});
