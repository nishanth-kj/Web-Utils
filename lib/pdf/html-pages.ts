/** Turns HTML, text and tables into PDF pages with the browser's own layout engine. */

import { PDFDocument, StandardFonts } from "pdf-lib";
import { HiddenText } from "@/lib/pdf/hidden-text";

export interface HtmlPageOptions {
    paper?: string;
    orientation?: string;
    margin?: string;
}

const A4: [number, number] = [595.28, 841.89];
const LETTER: [number, number] = [612, 792];
/** Pixels drawn per CSS pixel, so text stays sharp in print. */
const SHARPNESS = 2;
const XHTML = "http://www.w3.org/1999/xhtml";

const BASE_STYLE = `
html{background:#fff;color:#111;font:14px/1.5 Helvetica,Arial,sans-serif;overflow-wrap:anywhere}
body{margin:0}
img,svg,video,canvas{max-width:100%;height:auto}
h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1em 0 .4em}
body>:first-child{margin-top:0}
table{border-collapse:collapse}
td,th{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}
pre{white-space:pre-wrap;font:12px/1.5 "Courier New",Courier,monospace}
blockquote{margin:1em 0;padding-left:1em;border-left:3px solid #ccc;color:#444}
`;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text, keeping its line breaks. */
export function textHtml(text: string): string {
    return `<div style="white-space:pre-wrap">${escape(text)}</div>`;
}

/** Tables with a heading for each sheet. Wide tables use smaller text; no cell is cut short. */
export function tablesHtml(sheets: { name: string; rows: string[][] }[]): string {
    return sheets
        .filter((sheet) => sheet.rows.some((row) => row.some((cell) => cell?.trim())))
        .map(({ name, rows }) => {
            const columns = Math.max(...rows.map((row) => row.length));
            const size = columns > 14 ? 7 : columns > 9 ? 9 : columns > 6 ? 11 : 13;
            const cells = (row: string[], tag: string) => `<tr>${Array.from({ length: columns }, (_, i) => `<${tag}>${escape(row[i] ?? "")}</${tag}>`).join("")}</tr>`;
            return `<h2>${escape(name)}</h2><table style="width:100%;font-size:${size}px">${rows.map((row, i) => cells(row, i ? "td" : "th")).join("")}</table>`;
        })
        .join("");
}

/** Where to cut a tall layout into pages of `limit`. Cuts move up so they never run through a box; `breaks` always start a new page. */
export function pageCuts(total: number, limit: number, boxes: { y: number; h: number }[], breaks: number[] = []): number[] {
    const cuts = [0];
    for (;;) {
        const from = cuts[cuts.length - 1];
        const forced = breaks.filter((b) => b > from + 1 && b < total - 1 && b <= from + limit);
        if (forced.length) {
            cuts.push(Math.min(...forced));
            continue;
        }
        if (total - from <= limit) return [...cuts, total];
        let cut = from + limit;
        for (let moved = true; moved; ) {
            moved = false;
            for (const box of boxes) if (box.y < cut && box.y + box.h > cut && box.y > from) [cut, moved] = [box.y, true];
        }
        cuts.push(cut);
    }
}

/** Take out everything that could run code or load another page. The parsed document is inert, so nothing runs here. */
export function cleanHtml(html: string): Document {
    // eslint-disable-next-line no-control-regex
    const doc = new DOMParser().parseFromString(html.replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, ""), "text/html");
    doc.querySelectorAll("script,noscript,iframe,frame,object,embed,applet,link,meta,base,template").forEach((el) => el.remove());
    doc.querySelectorAll("*").forEach((el) => {
        for (const { name, value } of [...el.attributes]) {
            const address = /^(href|src|action|formaction|xlink:href|data|poster|srcset)$/i.test(name);
            // XML does not allow every attribute name that HTML does.
            if (/^on/i.test(name) || !/^[a-z_][\w.:-]*$/i.test(name) || (address && /^\s*(javascript|vbscript):/i.test(value))) el.removeAttribute(name);
        }
    });
    return doc;
}

/** Put pictures into the document itself. Ones the browser may not read are left out. */
async function inlineImages(doc: Document): Promise<number> {
    let missing = 0;
    await Promise.all(
        [...doc.querySelectorAll("img")].map(async (img) => {
            const src = img.getAttribute("src") ?? "";
            img.removeAttribute("srcset");
            img.removeAttribute("loading");
            if (/^data:image\//i.test(src)) return;
            try {
                if (!/^https?:/i.test(src)) throw new Error("not reachable");
                const blob = await (await fetch(src, { credentials: "omit", referrerPolicy: "no-referrer" })).blob();
                if (!blob.type.startsWith("image/")) throw new Error("not an image");
                img.src = await new Promise<string>((done, fail) => {
                    const reader = new FileReader();
                    reader.onload = () => done(String(reader.result));
                    reader.onerror = () => fail(reader.error);
                    reader.readAsDataURL(blob);
                });
            } catch {
                missing++;
                img.removeAttribute("src");
            }
        }),
    );
    return missing;
}

interface Word {
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
    size: number;
    bold: boolean;
}

/** Every visible word with its place in the layout, in CSS pixels. */
function laidOutWords(doc: Document): Word[] {
    const view = doc.defaultView!;
    const words: Word[] = [];
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const range = doc.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!parent || parent.tagName === "STYLE" || !node.textContent?.trim()) continue;
        const css = view.getComputedStyle(parent);
        if (css.visibility === "hidden") continue;
        const size = parseFloat(css.fontSize), bold = Number(css.fontWeight) >= 600;
        for (const m of node.textContent.matchAll(/\S+/g)) {
            range.setStart(node, m.index);
            range.setEnd(node, m.index + m[0].length);
            const r = range.getClientRects()[0];
            if (r?.width) words.push({ text: m[0], x: r.left, y: r.top, w: r.width, h: r.height, size, bold });
        }
    }
    return words;
}

/**
 * Lay out HTML in an isolated frame that cannot run scripts, then draw it page by page as pictures with the words placed
 * invisibly on top, so the result can be searched, copied and edited. Works for any language the browser can show.
 */
export async function renderHtmlToPdf(html: string, options: HtmlPageOptions = {}, title = "document"): Promise<{ bytes: Uint8Array; missingImages: number }> {
    const [pw, ph] = options.paper === "letter" ? LETTER : A4;
    const [W, H] = options.orientation === "landscape" ? [ph, pw] : [pw, ph];
    const margin = Math.min(200, Math.max(0, Number(options.margin ?? 40) || 0));
    const pt = 72 / 96;
    const width = Math.round((W - margin * 2) / pt), pageHeight = Math.floor((H - margin * 2) / pt);

    const source = cleanHtml(html);
    const missingImages = await inlineImages(source);
    const base = source.createElement("style");
    base.textContent = BASE_STYLE;
    source.head.prepend(base);

    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:${pageHeight}px;border:0;visibility:hidden`;
    // Hidden frames still need visible content for measuring, so visibility is reset inside.
    base.textContent += "html{visibility:visible}";
    try {
        await new Promise<void>((done) => {
            frame.onload = () => done();
            frame.srcdoc = `<!DOCTYPE html>${source.documentElement.outerHTML}`;
            document.body.append(frame);
        });
        const page = frame.contentDocument!;
        await Promise.all([...page.images].filter((img) => img.src).map((img) => img.decode().catch(() => undefined)));
        const total = Math.max(1, Math.ceil(page.body.getBoundingClientRect().bottom));
        const words = laidOutWords(page);
        const whole = [...page.querySelectorAll("tr,img,svg")].map((el) => el.getBoundingClientRect()).filter((r) => r.height < pageHeight).map((r) => ({ y: r.top, h: r.height }));
        const breaks = [...page.body.querySelectorAll("*")].flatMap((el) => {
            const css = page.defaultView!.getComputedStyle(el), r = el.getBoundingClientRect();
            return [...(css.breakAfter === "page" ? [r.bottom] : []), ...(css.breakBefore === "page" ? [r.top] : [])];
        });
        const cuts = pageCuts(total, pageHeight, [...words, ...whole], breaks);

        page.documentElement.setAttribute("xmlns", XHTML);
        const markup = new XMLSerializer().serializeToString(page.documentElement);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${total}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
        const picture = new Image();
        picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await picture.decode().catch(() => {
            throw new Error("This document could not be drawn. Its HTML may be too complex or too long.");
        });

        const doc = await PDFDocument.create();
        doc.setTitle(title);
        // Western words keep a real font, so the editor can tell bold and regular apart.
        const fonts = [await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold)];
        const known = new Set(fonts[0].getCharacterSet());
        const hidden = new HiddenText(doc);
        const canvas = document.createElement("canvas");
        for (let i = 0; i + 1 < cuts.length; i++) {
            const y = cuts[i], h = Math.max(1, cuts[i + 1] - y);
            canvas.width = width * SHARPNESS;
            canvas.height = Math.ceil(h * SHARPNESS);
            const ctx = canvas.getContext("2d")!;
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.setTransform(SHARPNESS, 0, 0, SHARPNESS, 0, -y * SHARPNESS);
            ctx.drawImage(picture, 0, 0);
            const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
            if (!blob) throw new Error("This page is too large to convert.");
            const sheet = doc.addPage([W, H]);
            const height = (canvas.height / SHARPNESS) * pt;
            sheet.drawImage(await doc.embedJpg(await blob.arrayBuffer()), { x: margin, y: H - margin - height, width: width * pt, height });
            for (const word of words) {
                if (word.y < y - 0.5 || word.y >= y + h - 0.5) continue;
                const text = word.text.normalize("NFC");
                const baseline = word.y - y + (word.h + word.size * 0.72) / 2;
                if ([...text].some((ch) => !known.has(ch.codePointAt(0)!))) hidden.draw(sheet, text, { x: margin + word.x * pt, y: H - margin - baseline * pt, size: word.size * pt, width: word.w * pt });
                else sheet.drawText(text, { x: margin + word.x * pt, y: H - margin - baseline * pt, size: word.size * pt, font: fonts[word.bold ? 1 : 0], opacity: 0 });
            }
        }
        hidden.finish();
        return { bytes: await doc.save(), missingImages };
    } finally {
        frame.remove();
    }
}
