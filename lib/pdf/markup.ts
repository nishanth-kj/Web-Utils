/** Drawings, highlights, notes, links and form fields placed on pages in the PDF editor. */

import { BlendMode, LineCapStyle, PDFDocument, PDFHexString, PDFName, PDFString, type PDFPage } from "pdf-lib";
import { hexColor } from "@/lib/pdf/page-edits";
import type { Box } from "@/lib/pdf/page-text";
import { drawUpright, pageRect } from "@/lib/pdf/upright";

export type MarkKind = "highlight" | "underline" | "strike" | "pen" | "line" | "arrow" | "rect" | "ellipse" | "cover" | "note" | "link" | "textfield" | "checkbox" | "dropdown";

export interface Mark {
    id: string;
    page: number;
    kind: MarkKind;
    /** Percent of the displayed page, from the top left. Every point of a pen stroke, otherwise the two ends of the drag. */
    points: [number, number][];
    /** The lines covered, for highlight, underline and strike. */
    boxes?: Box[];
    color: string;
    /** Line width in points. */
    width: number;
    /** 0 to 1. */
    opacity: number;
    fill?: boolean;
    /** Note text, link address, or field name. */
    text?: string;
    /** Dropdown choices, one per line. */
    options?: string;
}

export function markBox(mark: Mark): Box {
    if (mark.boxes?.length) {
        const x = Math.min(...mark.boxes.map((b) => b.x)), y = Math.min(...mark.boxes.map((b) => b.y));
        return { x, y, w: Math.max(...mark.boxes.map((b) => b.x + b.w)) - x, h: Math.max(...mark.boxes.map((b) => b.y + b.h)) - y };
    }
    const xs = mark.points.map((p) => p[0]), ys = mark.points.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

export function moveMark(mark: Mark, dx: number, dy: number): Mark {
    return { ...mark, points: mark.points.map(([x, y]) => [x + dx, y + dy]), boxes: mark.boxes?.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy })) };
}

/** The two short strokes of an arrow head at `end`, in the units of the points. */
export function arrowHead(start: [number, number], end: [number, number], size: number): [[number, number], [number, number]] {
    const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
    const tip = (turn: number): [number, number] => [end[0] - size * Math.cos(angle + turn), end[1] - size * Math.sin(angle + turn)];
    return [tip(0.45), tip(-0.45)];
}

/** Web, mail and phone links only, so a PDF never gets a script or file link. */
export function linkAddress(text: string): string {
    const raw = text.trim();
    const full = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(raw) ? `mailto:${raw}` : `https://${raw}`;
    let url: URL;
    try {
        url = new URL(full);
    } catch {
        throw new Error("Enter a link such as https://example.com.");
    }
    if (!raw || !["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) throw new Error("Links can be web, mailto: or tel: addresses.");
    return url.href;
}

function addNote(doc: PDFDocument, page: PDFPage, mark: Mark, box: { x: number; y: number }) {
    const text = mark.text?.trim();
    if (!text) throw new Error("Write something in each note, or remove it.");
    const rect = pageRect(page, { x: box.x, y: box.y - 20, width: 20, height: 20 });
    const { red, green, blue } = hexColor(mark.color);
    const look = doc.context.stream(`q ${red} ${green} ${blue} rg 0.2 G 0.8 w 1 1 18 18 re B 0.2 g 4 13 12 1.4 re f 4 9.5 12 1.4 re f 4 6 8 1.4 re f Q`, { Type: "XObject", Subtype: "Form", BBox: [0, 0, 20, 20] });
    page.node.addAnnot(doc.context.register(doc.context.obj({
        Type: "Annot",
        Subtype: "Text",
        Rect: [rect.x, rect.y, rect.x + rect.width, rect.y + rect.height],
        Contents: PDFHexString.fromText(text),
        Name: "Comment",
        C: [red, green, blue],
        F: 28,
        M: PDFString.fromDate(new Date()),
        AP: { N: doc.context.register(look) },
    })));
}

function addField(doc: PDFDocument, page: PDFPage, mark: Mark, box: { x: number; y: number; width: number; height: number }) {
    if (page.getRotation().angle % 360) throw new Error(`Page ${mark.page + 1} is rotated. Form fields can only be placed on upright pages.`);
    const form = doc.getForm();
    const taken = new Set(form.getFields().map((field) => field.getName()));
    const wanted = mark.text?.trim().replace(/\./g, " ") || (mark.kind === "checkbox" ? "Checkbox" : mark.kind === "dropdown" ? "Choice" : "Text");
    let name = wanted;
    for (let n = 2; taken.has(name); n++) name = `${wanted} ${n}`;
    const place = { ...pageRect(page, box), borderWidth: 1, borderColor: hexColor("#6b7280"), backgroundColor: hexColor("#ffffff") };
    if (mark.kind === "checkbox") form.createCheckBox(name).addToPage(page, place);
    else if (mark.kind === "dropdown") {
        const options = (mark.options ?? "").split("\n").map((o) => o.trim()).filter(Boolean);
        if (!options.length) throw new Error(`Add choices for the dropdown "${name}", one per line.`);
        const field = form.createDropdown(name);
        field.addOptions(options);
        field.addToPage(page, place);
    } else {
        const field = form.createTextField(name);
        field.addToPage(page, place);
        if (box.height > 40) field.enableMultiline();
    }
}

/** Write the marks into the PDF. Notes, links and fields stay interactive; everything else becomes part of the page. */
export async function applyMarks(bytes: Uint8Array, marks: Mark[]): Promise<Uint8Array> {
    if (!marks.length) throw new Error("Draw something on the page first.");
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    for (const mark of marks) {
        const page = doc.getPage(mark.page);
        const color = hexColor(mark.color);
        drawUpright(page, ({ width, height }) => {
            const at = ([x, y]: [number, number]): [number, number] => [(x / 100) * width, (y / 100) * height];
            const area = (b: Box) => ({ x: (b.x / 100) * width, y: height - ((b.y + b.h) / 100) * height, width: (b.w / 100) * width, height: (b.h / 100) * height });
            const box = area(markBox(mark));
            const stroke = (points: [number, number][]) =>
                page.drawSvgPath(points.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" "), {
                    x: 0, y: height, borderColor: color, borderWidth: mark.width, borderOpacity: mark.opacity, borderLineCap: LineCapStyle.Round,
                });
            const boxes = (mark.boxes?.length ? mark.boxes : [markBox(mark)]).map(area);
            const outline = { borderColor: color, borderWidth: mark.width, borderOpacity: mark.opacity, ...(mark.fill ? { color, opacity: mark.opacity } : {}) };
            const points = mark.points.map(at);
            switch (mark.kind) {
                case "highlight":
                    boxes.forEach((b) => page.drawRectangle({ ...b, color, opacity: mark.opacity, blendMode: BlendMode.Multiply }));
                    break;
                case "underline":
                case "strike":
                    boxes.forEach((b) => {
                        const y = b.y + b.height * (mark.kind === "underline" ? 0.1 : 0.45);
                        page.drawLine({ start: { x: b.x, y }, end: { x: b.x + b.width, y }, thickness: mark.width, color, opacity: mark.opacity });
                    });
                    break;
                case "pen":
                    stroke(points.length > 1 ? points : [points[0], [points[0][0] + 0.1, points[0][1]]]);
                    break;
                case "line":
                    stroke([points[0], points[points.length - 1]]);
                    break;
                case "arrow": {
                    const [start, end] = [points[0], points[points.length - 1]];
                    const [left, right] = arrowHead(start, end, 6 + mark.width * 3);
                    stroke([start, end]);
                    stroke([left, end, right]);
                    break;
                }
                case "rect":
                    page.drawRectangle({ ...box, ...outline });
                    break;
                case "ellipse":
                    page.drawEllipse({ x: box.x + box.width / 2, y: box.y + box.height / 2, xScale: box.width / 2, yScale: box.height / 2, ...outline });
                    break;
                case "cover":
                    page.drawRectangle({ ...box, color });
                    break;
                case "note":
                    addNote(doc, page, mark, { x: points[0][0], y: height - points[0][1] });
                    break;
                case "link": {
                    const r = pageRect(page, box);
                    page.node.addAnnot(doc.context.register(doc.context.obj({
                        Type: "Annot",
                        Subtype: "Link",
                        Rect: [r.x, r.y, r.x + r.width, r.y + r.height],
                        Border: [0, 0, 0],
                        A: { Type: "Action", S: "URI", URI: PDFString.of(linkAddress(mark.text ?? "").replace(/[()\\]/g, encodeURIComponent)) },
                    })));
                    break;
                }
                default:
                    addField(doc, page, mark, box);
            }
        });
    }
    // Only field text needs a redraw; other pages keep their appearance.
    if (doc.catalog.has(PDFName.of("AcroForm")) && marks.some((m) => m.kind === "textfield" || m.kind === "checkbox" || m.kind === "dropdown")) doc.getForm().updateFieldAppearances();
    return doc.save();
}
