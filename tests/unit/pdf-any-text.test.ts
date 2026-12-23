import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fieldFont, textWriter, type TextFace } from "@/lib/pdf/any-text";
import { HiddenText, visualOrder } from "@/lib/pdf/hidden-text";
import { fillForm } from "@/lib/pdf/more";

/** The words a reader finds when searching or copying. */
async function textOf(bytes: Uint8Array): Promise<string> {
    const page = await (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise).getPage(1);
    return (await page.getTextContent()).items.map((item) => ("str" in item ? item.str : "")).join("");
}

const loaded: string[] = [];
beforeAll(() => {
    vi.stubGlobal("fetch", async (url: URL) => {
        const path = decodeURIComponent(url.pathname);
        loaded.push(path.split("/").at(-1)!);
        return new Response(readFileSync(join(process.cwd(), "node_modules", path.slice(path.indexOf("@expo-google-fonts")))));
    });
});

async function written(text: string, face: TextFace) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 200]);
    const writer = await textWriter(doc, [{ text, face }]);
    writer.draw(page, text, face, { x: 20, y: 100, size: 16 });
    return { bytes: await doc.save(), width: writer.width(text, face, 16) };
}

describe("text in any language", () => {
    it("uses the reader's own fonts for Western European text", async () => {
        const { bytes } = await written("Café 25 €", { font: "sans" });
        expect(await textOf(bytes)).toBe("Café 25 €");
        expect(loaded).toEqual([]);
        expect(bytes.length).toBeLessThan(5_000);
    });

    it.each([
        ["Привет, мир", { font: "sans", bold: true }, "NotoSans_700Bold.ttf"],
        ["Καλημέρα κόσμε", { font: "serif", italic: true }, "NotoSerif_400Regular_Italic.ttf"],
        ["Tiếng Việt", { font: "mono" }, "NotoSansMono_400Regular.ttf"],
    ] as const)("embeds only the letters used for %s", async (text, face, file) => {
        const { bytes, width } = await written(text, face);
        expect(await textOf(bytes)).toBe(text);
        expect(loaded).toContain(file);
        expect(width).toBeGreaterThan(20);
        expect(bytes.length).toBeLessThan(60_000);
    });

    it("fills form fields in Cyrillic and says which alphabets a field cannot hold", async () => {
        const doc = await PDFDocument.create();
        doc.getForm().createTextField("Name").addToPage(doc.addPage([300, 200]), { x: 20, y: 100, width: 200, height: 24 });
        const bytes = await doc.save();
        const file = { name: "f.pdf", type: "application/pdf", bytes };
        const filled = (await fillForm([file], { values: "Name = Анна", flatten: "yes" })).files![0].bytes;
        expect(await textOf(filled)).toBe("Анна");
        await expect(fieldFont(await PDFDocument.create(), ["नमस्ते"])).rejects.toThrow(/Latin, Greek and Cyrillic/);
    });
});

describe("hidden text", () => {
    it.each(["नमस्ते दुनिया", "日本語のテキスト", "😀 ok"])("can be searched: %s", async (text) => {
        const doc = await PDFDocument.create();
        const page = doc.addPage([400, 200]);
        const hidden = new HiddenText(doc);
        hidden.draw(page, text, { x: 20, y: 100, size: 16, width: 120 });
        hidden.finish();
        expect((await textOf(await doc.save())).normalize("NFC")).toBe(text.normalize("NFC"));
    });

    it("keeps more letters than one font can hold", async () => {
        const text = Array.from({ length: 600 }, (_, i) => String.fromCodePoint(0x4e00 + i)).join("");
        const doc = await PDFDocument.create();
        const hidden = new HiddenText(doc);
        hidden.draw(doc.addPage([400, 200]), text, { x: 0, y: 100, size: 10, width: 380 });
        hidden.finish();
        expect(await textOf(await doc.save())).toBe(text);
    });

    it("reads right-to-left text back in the right order", async () => {
        expect(visualOrder("abc")).toBe("abc");
        expect(visualOrder("שלום 123")).toBe("123 םולש");
        const doc = await PDFDocument.create();
        const hidden = new HiddenText(doc);
        hidden.draw(doc.addPage([400, 200]), "مرحبا", { x: 20, y: 100, size: 16, width: 60 });
        hidden.finish();
        expect(await textOf(await doc.save())).toBe("مرحبا");
    });
});
