/** Turns whatever the PDF editor is given (PDFs, images, documents, sheets) into one PDF. */

import { PDFDocument } from "pdf-lib";
import type { PdfIn } from "@/lib/pdf/edit";

export interface OpenOptions {
    paper: "a4" | "letter";
    orientation: "portrait" | "landscape";
    /** Points of white space around converted HTML and Word pages. */
    margin: string;
    /** "image" makes each page the size of its picture. */
    imagePage: "image" | "a4";
}

export const DEFAULT_OPEN_OPTIONS: OpenOptions = { paper: "a4", orientation: "portrait", margin: "40", imagePage: "image" };

export const OPEN_ACCEPT =
    "application/pdf,.pdf,image/png,image/jpeg,.png,.jpg,.jpeg,.webp,.svg,.gif,.bmp,.avif,.heic,.heif,.docx,.pptx,.html,.htm,.md,.markdown,.txt,.csv,.tsv,.xlsx";

/** Thrown when a PDF needs a password, or the one given did not work. */
export class PasswordNeededError extends Error {
    constructor(readonly fileName: string, message: string) {
        super(message);
        this.name = "PasswordNeededError";
    }
}

export type OpenKind = "pdf" | "image" | "picture" | "heic" | "docx" | "pptx" | "html" | "text" | "csv" | "xlsx";

const KINDS: [OpenKind, RegExp, RegExp][] = [
    ["pdf", /\.pdf$/i, /^application\/pdf$/],
    ["heic", /\.hei[cf]$/i, /^image\/hei[cf]$/],
    ["image", /\.(png|jpe?g)$/i, /^image\/(png|jpeg)$/],
    // Pictures a PDF cannot hold directly; the browser redraws them as PNG.
    ["picture", /\.(webp|svg|gif|bmp|avif)$/i, /^image\/(webp|svg\+xml|gif|bmp|avif)$/],
    ["docx", /\.docx$/i, /wordprocessingml\.document$/],
    ["pptx", /\.pptx$/i, /presentationml\.presentation$/],
    ["xlsx", /\.xlsx$/i, /spreadsheetml\.sheet$/],
    ["html", /\.html?$/i, /^text\/html$/],
    ["csv", /\.(csv|tsv)$/i, /^text\/(csv|tab-separated-values)$/],
    ["text", /\.(txt|md|markdown)$/i, /^text\/(plain|markdown)$/],
];

export function openKind(file: { name: string; type?: string }): OpenKind {
    const kind = KINDS.find(([, ext]) => ext.test(file.name)) ?? KINDS.find(([, , mime]) => mime.test(file.type ?? ""));
    if (!kind) throw new Error(`${file.name} cannot be opened here. Use a PDF, PNG, JPG, WebP, SVG, HEIC, DOCX, PPTX, HTML, Markdown, text, CSV or XLSX file.`);
    return kind[0];
}

/** Rows of a CSV or TSV file, whichever separator it uses. */
export async function delimitedRows(bytes: Uint8Array): Promise<string[][]> {
    const { parseCsv } = await import("@/lib/csv");
    const text = new TextDecoder().decode(bytes).trim().replace(/\r\n?/g, "\n");
    const first = text.split("\n", 1)[0];
    return parseCsv(text, first.includes("\t") ? "\t" : first.split(";").length > first.split(",").length ? ";" : ",");
}

async function redrawAsPng(file: PdfIn): Promise<PdfIn> {
    const svg = /\.svg$/i.test(file.name) || file.type === "image/svg+xml";
    const url = URL.createObjectURL(new Blob([file.bytes as BlobPart], { type: svg ? "image/svg+xml" : (file.type ?? "") }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => {
            throw new Error(`${file.name} could not be read as an image.`);
        });
        // Vector art is drawn larger so it stays sharp in print.
        const scale = svg ? Math.max(1, Math.min(4, 2400 / Math.max(image.naturalWidth || 300, image.naturalHeight || 300))) : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round((image.naturalWidth || 300) * scale);
        canvas.height = Math.round((image.naturalHeight || 300) * scale);
        canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
        if (!blob) throw new Error(`${file.name} is too large to convert.`);
        return { name: `${file.name}.png`, type: "image/png", bytes: new Uint8Array(await blob.arrayBuffer()) };
    } finally {
        URL.revokeObjectURL(url);
    }
}

async function openOne(file: PdfIn, options: OpenOptions, password: string): Promise<{ bytes: Uint8Array; note?: string }> {
    const kind = openKind(file);
    if (!file.bytes.length) throw new Error(`${file.name} is empty.`);
    if (kind === "pdf") {
        const { isEncrypted } = await import("@/lib/pdf/security");
        const unreadable = () => new Error(`${file.name} is not a readable PDF.`);
        const encrypted = await isEncrypted(file.bytes).catch(() => {
            throw unreadable();
        });
        if (encrypted) {
            const { unlockPdf } = await import("@/lib/pdf/edit");
            try {
                // PDFs that only restrict printing or copying open with an empty password.
                const unlocked = await unlockPdf([file], { password });
                return { bytes: unlocked.files![0].bytes, note: unlocked.text };
            } catch (caught) {
                throw new PasswordNeededError(file.name, password ? (caught as Error).message : `${file.name} is password-protected.`);
            }
        }
        try {
            await PDFDocument.load(file.bytes, { updateMetadata: false });
        } catch {
            throw unreadable();
        }
        return { bytes: file.bytes };
    }
    if (kind === "picture") return openOne(await redrawAsPng(file), options, password);
    if (kind === "image") {
        const { combinePdfAndImages } = await import("@/lib/pdf/more");
        return { bytes: (await combinePdfAndImages([file], { page: options.imagePage })).files![0].bytes };
    }
    if (kind === "csv" || kind === "text" || kind === "xlsx") {
        const { renderHtmlToPdf, tablesHtml, textHtml } = await import("@/lib/pdf/html-pages");
        const name = file.name.replace(/\.[^.]+$/, "");
        let html: string;
        if (kind === "text") {
            const text = new TextDecoder().decode(file.bytes);
            if (!text.trim()) throw new Error(`${file.name} has no text.`);
            html = /\.(md|markdown)$/i.test(file.name) || file.type === "text/markdown" ? (await import("@/lib/parsers")).markdownToHtml(text) : textHtml(text);
        } else {
            html = tablesHtml(kind === "xlsx" ? (await import("@/lib/xlsx-ops")).xlsxToSheets(file.bytes) : [{ name, rows: await delimitedRows(file.bytes) }]);
            if (!html) throw new Error(`${file.name} has no rows.`);
        }
        const layout = { paper: options.paper, orientation: options.orientation, margin: options.margin };
        return { bytes: (await renderHtmlToPdf(html, layout, name)).bytes };
    }
    const edit = await import("@/lib/pdf/edit");
    const layout = { paper: options.paper, orientation: options.orientation, margin: options.margin };
    const result =
        kind === "heic" ? await edit.heicToPdf([file], { page: options.imagePage === "a4" ? "a4" : "photo" })
        : kind === "docx" ? await edit.docxToPdf([file], layout)
        : kind === "pptx" ? await edit.pptxToPdf([file], { paper: options.paper })
        : await edit.htmlToPdf([file], layout);
    return { bytes: result.files![0].bytes, note: kind === "heic" ? undefined : result.text };
}

/** Convert each file and join them in order. A single PDF is returned untouched. */
export async function openAsPdf(files: PdfIn[], options: OpenOptions = DEFAULT_OPEN_OPTIONS, password = ""): Promise<{ bytes: Uint8Array; notes: string[] }> {
    if (!files.length) throw new Error("Choose a file first.");
    files.forEach(openKind);
    const parts: Uint8Array[] = [];
    const notes: string[] = [];
    for (const file of files) {
        const part = await openOne(file, options, password);
        parts.push(part.bytes);
        if (part.note) notes.push(part.note);
    }
    if (parts.length === 1) return { bytes: parts[0], notes };
    const { mergePdfs } = await import("@/lib/pdf-ops");
    return { bytes: await mergePdfs(parts), notes };
}
