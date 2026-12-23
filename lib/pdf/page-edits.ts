/** Page arranging and free text placement for the PDF editor. */

import { degrees, PDFDocument, PDFName, type PDFPage } from "pdf-lib";
import { hexColor, textWriter, type TextWriter } from "@/lib/pdf/any-text";
import { drawUpright } from "@/lib/pdf/upright";

export interface PagePlan {
    /** Zero-based page in the current document. */
    index: number;
    /** Clockwise degrees to add to the page's rotation. */
    rotate: number;
}

export interface TextItem {
    id: string;
    /** Zero-based page. */
    page: number;
    /** Percent of the page as displayed, from the left and the top. */
    x: number;
    y: number;
    text: string;
}

export interface TextStyle {
    font: "sans" | "serif" | "mono";
    size: number;
    color: string;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
}

export const LINE_HEIGHT = 1.2;

function checkSize(size: number) {
    if (!(size >= 1 && size <= 400)) throw new Error("Use a text size between 1 and 400.");
}

/** Draw lines with the first baseline at (x, y), in displayed coordinates. */
function drawLines(page: PDFPage, text: string, x: number, y: number, writer: TextWriter, style: TextStyle) {
    const color = hexColor(style.color);
    text.split("\n").forEach((line, k) => {
        const at = y - k * style.size * LINE_HEIGHT;
        if (!line.trim()) return;
        writer.draw(page, line, style, { x, y: at, size: style.size });
        if (style.underline) page.drawLine({ start: { x, y: at - style.size * 0.12 }, end: { x: x + writer.width(line, style, style.size), y: at - style.size * 0.12 }, thickness: Math.max(0.5, style.size * 0.05), color });
    });
}

/** Where the baseline sits below the top of a line, as a share of the font size. */
const ASCENT = 0.85;
const INHERITED = ["Resources", "MediaBox", "CropBox", "Rotate"].map((key) => PDFName.of(key));

function turn(page: { getRotation(): { angle: number }; setRotation(r: ReturnType<typeof degrees>): void }, by: number) {
    if (by) page.setRotation(degrees((((page.getRotation().angle + by) % 360) + 360) % 360));
}

/**
 * Reorder, rotate, repeat and drop pages. When every page is kept the document is
 * changed in place, so bookmarks, form fields and metadata survive. Dropping pages
 * copies the rest into a new file, so no deleted content is left behind in it.
 */
export async function arrangePages(bytes: Uint8Array, plan: PagePlan[]): Promise<Uint8Array> {
    if (!plan.length) throw new Error("A PDF needs at least one page.");
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const count = doc.getPageCount();
    if (plan.some((p) => p.index < 0 || p.index >= count)) throw new Error(`Pages must be between 1 and ${count}.`);

    if (new Set(plan.map((p) => p.index)).size < count) {
        const out = await PDFDocument.create({ updateMetadata: false });
        const copied = await out.copyPages(doc, plan.map((p) => p.index));
        copied.forEach((page, i) => {
            turn(page, plan[i].rotate);
            out.addPage(page);
        });
        const title = doc.getTitle(), author = doc.getAuthor(), subject = doc.getSubject(), keywords = doc.getKeywords();
        if (title) out.setTitle(title);
        if (author) out.setAuthor(author);
        if (subject) out.setSubject(subject);
        if (keywords) out.setKeywords([keywords]);
        return out.save();
    }

    const pages = doc.getPages();
    if (plan.length === count && plan.every((p, i) => p.index === i)) {
        plan.forEach((p) => turn(pages[p.index], p.rotate));
        return doc.save();
    }
    // Attributes inherited from the page tree would be lost when a page moves in it.
    for (const { node } of pages) {
        for (const key of INHERITED) {
            const value = node.getInheritableAttribute(key);
            if (value && !node.has(key)) node.set(key, value);
        }
    }
    const used = new Set<number>();
    const next = [];
    for (const { index, rotate } of plan) {
        const page = used.has(index) ? (await doc.copyPages(doc, [index]))[0] : pages[index];
        used.add(index);
        next.push({ page, rotate });
    }
    for (let i = count - 1; i >= 0; i--) doc.removePage(i);
    for (const { page, rotate } of next) {
        turn(page, rotate);
        doc.addPage(page);
    }
    return doc.save();
}

/** Draw text where it was placed on the displayed page, whatever its rotation or crop. */
export async function placeText(bytes: Uint8Array, items: TextItem[], style: TextStyle): Promise<Uint8Array> {
    const wanted = items.filter((item) => item.text.trim());
    if (!wanted.length) throw new Error("Click the page to place some text first.");
    hexColor(style.color);
    checkSize(style.size);
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const writer = await textWriter(doc, wanted.flatMap((item) => item.text.split("\n").map((text) => ({ text, face: style }))));
    for (const item of wanted) {
        const page = doc.getPage(item.page);
        drawUpright(page, ({ width, height }) => drawLines(page, item.text, (item.x / 100) * width, height - (item.y / 100) * height - style.size * ASCENT, writer, style));
    }
    return doc.save();
}

/** New words for a line that is already on the page. Positions are percent of the displayed page, from the top left. */
export interface TextEdit {
    id: string;
    page: number;
    original: string;
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
    baseline: number;
    /** Colour behind the text, used to cover the old words. */
    background: string;
    style: TextStyle;
}

/** Cover each old line and draw the new words on its baseline. Empty text only removes the line from view. */
export async function replaceText(bytes: Uint8Array, edits: TextEdit[]): Promise<Uint8Array> {
    if (!edits.length) throw new Error("Click a line of text to change it first.");
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    edits.forEach((edit) => checkSize(edit.style.size));
    const writer = await textWriter(doc, edits.flatMap((edit) => edit.text.split("\n").map((text) => ({ text, face: edit.style }))));
    for (const edit of edits) {
        const page = doc.getPage(edit.page);
        drawUpright(page, ({ width, height }) => {
            const px = (n: number) => (n / 100) * width, py = (n: number) => height - (n / 100) * height;
            page.drawRectangle({ x: px(edit.x) - 0.5, y: py(edit.y + edit.h), width: px(edit.w) + 1, height: (edit.h / 100) * height, color: hexColor(edit.background) });
            if (edit.text.trim()) drawLines(page, edit.text, px(edit.x), py(edit.baseline), writer, edit.style);
        });
    }
    return doc.save();
}
