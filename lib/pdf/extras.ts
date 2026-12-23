/** Page labels, backgrounds, attachments, form export and page replacement for the PDF editor. */

import { AFRelationship, PDFDict, PDFDocument, PDFHexString, PDFName, PDFArray } from "pdf-lib";
import type { PdfFile, PdfResult } from "@/lib/pdf/operations";
import { pages as pageSpec } from "@/lib/pdf/more";
import { hexColor } from "@/lib/pdf/page-edits";
import { drawUpright } from "@/lib/pdf/upright";

type Fields = Record<string, string>;
const MIME = "application/pdf";
const stem = (name: string) => name.replace(/\.[^.]+$/, "") || "document";
const load = (file: PdfFile) => PDFDocument.load(file.bytes, { updateMetadata: false });
const result = async (doc: PDFDocument, name: string, text: string): Promise<PdfResult> => ({ text, files: [{ name, bytes: await doc.save(), mime: MIME }] });

/** Insert the pages of `added` after page `after` (0 puts them first). */
export async function insertPages(open: PdfFile, added: Uint8Array, after: number): Promise<Uint8Array> {
    const doc = await load(open);
    const count = doc.getPageCount();
    if (!Number.isInteger(after) || after < 0 || after > count) throw new Error(`"After page" must be from 0 (at the start) to ${count}.`);
    const src = await PDFDocument.load(added, { updateMetadata: false });
    (await doc.copyPages(src, src.getPageIndices())).forEach((page, i) => doc.insertPage(after + i, page));
    return doc.save();
}

/** Swap chosen pages for the pages of another PDF, one for one. */
export async function replacePages(files: PdfFile[], fields: Fields): Promise<PdfResult> {
    const [open, other] = files;
    if (!other) throw new Error("Choose the PDF with the new pages.");
    const doc = await load(open);
    const src = await load(other);
    const targets = pageSpec(fields.pages, doc.getPageCount(), "none");
    if (!targets.length) throw new Error("Enter the pages to replace, such as 2 or 4-6.");
    if (targets.length > src.getPageCount()) throw new Error(`${other.name} has ${src.getPageCount()} pages, but ${targets.length} are being replaced.`);
    const fresh = await doc.copyPages(src, targets.map((_, i) => i));
    targets.forEach((target, i) => {
        doc.removePage(target);
        doc.insertPage(target, fresh[i]);
    });
    // Copied out so the replaced pages do not stay hidden in the file.
    const out = await PDFDocument.create({ updateMetadata: false });
    (await out.copyPages(doc, doc.getPageIndices())).forEach((page) => out.addPage(page));
    return result(out, `${stem(open.name)}-replaced.pdf`, `Replaced page${targets.length === 1 ? "" : "s"} ${targets.map((t) => t + 1).join(", ")} with pages from ${other.name}. Bookmarks and form fields are not kept.`);
}

const LABELS: Record<string, string | null> = { decimal: "D", roman: "r", Roman: "R", letters: "a", Letters: "A", none: null };

/** The page numbers readers show in their page box, such as i, ii, iii, 1, 2. */
export async function setPageLabels(files: PdfFile[], fields: Fields): Promise<PdfResult> {
    const doc = await load(files[0]);
    const count = doc.getPageCount();
    const lines = (fields.ranges ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error("Write at least one line, such as 1 | roman.");
    const nums = new Map<number, PDFDict>();
    for (const line of lines) {
        const [from, style = "decimal", prefix = "", start = "1"] = line.split("|").map((p) => p.trim());
        const page = Number(from), first = Number(start || 1);
        if (!Number.isInteger(page) || page < 1 || page > count) throw new Error(`"${line}" should start with a page from 1 to ${count}.`);
        if (!(style in LABELS)) throw new Error(`"${style}" is not a style. Use decimal, roman, Roman, letters, Letters or none.`);
        if (!Number.isInteger(first) || first < 1) throw new Error(`"${line}" should start counting from 1 or more.`);
        const label = doc.context.obj({ St: first });
        if (LABELS[style]) label.set(PDFName.of("S"), PDFName.of(LABELS[style]));
        if (prefix) label.set(PDFName.of("P"), PDFHexString.fromText(prefix));
        nums.set(page - 1, label);
    }
    if (!nums.has(0)) nums.set(0, doc.context.obj({ S: "D", St: 1 }));
    doc.catalog.set(PDFName.of("PageLabels"), doc.context.obj({ Nums: [...nums].sort((a, b) => a[0] - b[0]).flat() }));
    return result(doc, `${stem(files[0].name)}-labels.pdf`, `Page labels set from ${lines.length} line${lines.length === 1 ? "" : "s"}. PDF readers show them in their page box.`);
}

/** Fill the page behind its content. */
export async function pageBackground(files: PdfFile[], fields: Fields): Promise<PdfResult> {
    const doc = await load(files[0]);
    const color = hexColor(fields.color || "#fff8e7");
    const targets = pageSpec(fields.pages, doc.getPageCount());
    for (const i of targets) {
        const page = doc.getPage(i);
        drawUpright(page, (size) => page.drawRectangle({ x: 0, y: 0, ...size, color }));
        const contents = page.node.Contents();
        if (contents instanceof PDFArray && contents.size() > 1) {
            const all = contents.asArray();
            page.node.set(PDFName.of("Contents"), doc.context.obj([all[all.length - 1], ...all.slice(0, -1)]));
        }
    }
    return result(doc, `${stem(files[0].name)}-background.pdf`, `Background added to ${targets.length} page${targets.length === 1 ? "" : "s"}. Pages that are pictures or have their own background may hide it.`);
}

export async function attachFiles(files: PdfFile[]): Promise<PdfResult> {
    const [open, ...rest] = files;
    if (!rest.length) throw new Error("Choose files to attach.");
    const doc = await load(open);
    for (const file of rest) await doc.attach(file.bytes, file.name, { mimeType: file.type || "application/octet-stream", modificationDate: new Date(), afRelationship: AFRelationship.Unspecified });
    return result(doc, `${stem(open.name)}-attachments.pdf`, `Attached ${rest.map((f) => f.name).join(", ")}.`);
}

export async function removeAttachments(files: PdfFile[]): Promise<PdfResult> {
    const doc = await load(files[0]);
    const names = doc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
    const embedded = names?.lookupMaybe(PDFName.of("EmbeddedFiles"), PDFDict);
    if (!names || !embedded) return { text: "This PDF has no attachments." };
    names.delete(PDFName.of("EmbeddedFiles"));
    doc.catalog.delete(PDFName.of("AF"));
    // Copying keeps only what the pages use, so the attached data really leaves the file.
    const out = await PDFDocument.create({ updateMetadata: false });
    (await out.copyPages(doc, doc.getPageIndices())).forEach((page) => out.addPage(page));
    const title = doc.getTitle(), author = doc.getAuthor();
    if (title) out.setTitle(title);
    if (author) out.setAuthor(author);
    return result(out, `${stem(files[0].name)}-no-attachments.pdf`, "Attachments removed from the file. Bookmarks and form fields are not kept.");
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** Field values as name and value pairs. */
export function formValues(doc: PDFDocument): Record<string, string | boolean | string[]> {
    const values: Record<string, string | boolean | string[]> = {};
    for (const field of doc.getForm().getFields()) {
        const any = field as unknown as { getText?: () => string | undefined; isChecked?: () => boolean; getSelected?: () => string | string[] | undefined };
        if (any.getText) values[field.getName()] = any.getText() ?? "";
        else if (any.isChecked) values[field.getName()] = any.isChecked();
        else if (any.getSelected) values[field.getName()] = any.getSelected() ?? "";
    }
    return values;
}

export async function exportFormData(files: PdfFile[], fields: Fields): Promise<PdfResult> {
    const values = formValues(await load(files[0]));
    const names = Object.keys(values);
    if (!names.length) return { text: "This PDF has no form fields." };
    const csv = fields.format === "csv";
    const text = csv ? [["Field", "Value"], ...names.map((n) => [n, [values[n]].flat().join("; ")])].map((r) => r.map(csvCell).join(",")).join("\n") : JSON.stringify(values, null, 2);
    return { text, files: [{ name: `${stem(files[0].name)}-form.${csv ? "csv" : "json"}`, bytes: new TextEncoder().encode(text), mime: csv ? "text/csv" : "application/json" }] };
}

export async function flattenForm(files: PdfFile[]): Promise<PdfResult> {
    const doc = await load(files[0]);
    const count = doc.getForm().getFields().length;
    if (!count) return { text: "This PDF has no form fields." };
    doc.getForm().flatten();
    return result(doc, `${stem(files[0].name)}-flattened.pdf`, `${count} field${count === 1 ? "" : "s"} turned into ordinary page content.`);
}
