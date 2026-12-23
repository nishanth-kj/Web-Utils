/**
 * Draws text in any language. Western European text uses the fonts every PDF reader has. Other alphabets that need no
 * special shaping, such as Greek, Cyrillic and Vietnamese, embed the letters they use from Noto fonts. Everything else,
 * such as Hindi, Arabic, Chinese and emoji, is drawn by the browser and gets hidden words so it can be searched.
 */

import { degrees, rgb, StandardFonts, type PDFDocument, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { HiddenText } from "@/lib/pdf/hidden-text";

export interface TextFace {
    font: "sans" | "serif" | "mono";
    bold?: boolean;
    italic?: boolean;
    /** Such as #1f2937. Black when left out. */
    color?: string;
}

export function hexColor(hex: string) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) throw new Error("Choose a colour such as #000000.");
    return rgb(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255);
}

/** Regular, bold, italic, bold italic. */
const STANDARD = {
    sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
    serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
    mono: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
} as const;
/** Each address is written out so the bundler can copy the file. Noto Sans Mono has no italic. */
const NOTO: Record<TextFace["font"], (() => URL)[]> = {
    sans: [
        () => new URL("@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans/400Regular_Italic/NotoSans_400Regular_Italic.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans/700Bold_Italic/NotoSans_700Bold_Italic.ttf", import.meta.url),
    ],
    serif: [
        () => new URL("@expo-google-fonts/noto-serif/400Regular/NotoSerif_400Regular.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-serif/700Bold/NotoSerif_700Bold.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-serif/400Regular_Italic/NotoSerif_400Regular_Italic.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-serif/700Bold_Italic/NotoSerif_700Bold_Italic.ttf", import.meta.url),
    ],
    mono: [
        () => new URL("@expo-google-fonts/noto-sans-mono/400Regular/NotoSansMono_400Regular.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans-mono/700Bold/NotoSansMono_700Bold.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans-mono/400Regular/NotoSansMono_400Regular.ttf", import.meta.url),
        () => new URL("@expo-google-fonts/noto-sans-mono/700Bold/NotoSansMono_700Bold.ttf", import.meta.url),
    ],
};
const CSS_FAMILY = { sans: "Helvetica, Arial, sans-serif", serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace' };

const variant = (face: TextFace) => (face.bold ? 1 : 0) + (face.italic ? 2 : 0);
const clean = (text: string) => text.normalize("NFC").replace(/\t/g, "    ").replace(/[\0-\x1f\x7f]/g, "");
const covers = (font: PDFFont, text: string) => {
    const known = new Set(font.getCharacterSet());
    return [...text].every((ch) => known.has(ch.codePointAt(0)!));
};
/** Letters that stand alone. Marks that must be placed over others need the browser's shaping. */
const SIMPLE = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}]*$/u;

/** Loads fonts once per document. */
class Fonts {
    private loaded = new Map<string, Promise<PDFFont>>();
    constructor(private doc: PDFDocument) {}

    standard(face: TextFace): Promise<PDFFont> {
        const name = STANDARD[face.font][variant(face)];
        return this.once(name, () => this.doc.embedFont(name));
    }

    noto(face: TextFace): Promise<PDFFont> {
        const url = NOTO[face.font][variant(face)]();
        return this.once(url.href, async () => {
            const [{ default: fontkit }, response] = await Promise.all([import("@pdf-lib/fontkit"), fetch(url)]);
            if (!response.ok) throw new Error("The font for these letters could not be loaded. Check your connection and try again.");
            this.doc.registerFontkit(fontkit);
            return this.doc.embedFont(await response.arrayBuffer(), { subset: true });
        });
    }

    private once(key: string, load: () => Promise<PDFFont>): Promise<PDFFont> {
        if (!this.loaded.has(key)) this.loaded.set(key, load());
        return this.loaded.get(key)!;
    }

    /** A font file that has every letter, or null when only the browser can draw the text. */
    async find(text: string, face: TextFace): Promise<PDFFont | null> {
        const standard = await this.standard(face);
        if (covers(standard, text)) return standard;
        if (!SIMPLE.test(text)) return null;
        const noto = await this.noto(face);
        return covers(noto, text) ? noto : null;
    }
}

/** A picture of a line. Sizes are shares of the font size. */
interface Picture {
    image: PDFImage;
    width: number;
    /** From the start of the text to the left edge, and from the baseline down to the bottom edge. */
    left: number;
    below: number;
    imageWidth: number;
    imageHeight: number;
}

const PICTURE_PX = 128;
const MAX_PICTURE_PX = 8000;

async function pictureOf(doc: PDFDocument, text: string, face: TextFace): Promise<Picture> {
    if (typeof document === "undefined") throw new Error(`"${text.slice(0, 20)}" uses letters that need a browser to draw.`);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const css = (px: number) => `${face.italic ? "italic " : ""}${face.bold ? "bold " : ""}${px}px ${CSS_FAMILY[face.font]}`;
    ctx.font = css(PICTURE_PX);
    const px = PICTURE_PX * Math.min(1, MAX_PICTURE_PX / Math.max(1, ctx.measureText(text).width));
    ctx.font = css(px);
    const m = ctx.measureText(text);
    const pad = 2;
    const left = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + pad, up = Math.ceil(m.actualBoundingBoxAscent) + pad, down = Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + pad;
    canvas.width = left + Math.ceil(Math.max(m.width, m.actualBoundingBoxRight)) + pad;
    canvas.height = Math.max(1, up + down);
    // Resizing a canvas resets its font.
    ctx.font = css(px);
    ctx.fillStyle = face.color ?? "#000000";
    ctx.fillText(text, left, up);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (!blob) throw new Error("This text is too long to draw on one line.");
    return { image: await doc.embedPng(await blob.arrayBuffer()), width: m.width / px, left: left / px, below: down / px, imageWidth: canvas.width / px, imageHeight: canvas.height / px };
}

export interface TextPlace {
    x: number;
    /** The baseline. */
    y: number;
    size: number;
    opacity?: number;
    /** Degrees, anticlockwise around (x, y). */
    rotate?: number;
}

export interface TextWriter {
    width(text: string, face: TextFace, size: number): number;
    draw(page: PDFPage, text: string, face: TextFace, place: TextPlace): void;
}

const keyOf = (text: string, face: TextFace) => `${face.font}|${variant(face)}|${face.color ?? ""}|${clean(text)}`;

/** Get everything ready for these lines, then draw them in any order. Each entry is one line. */
export async function textWriter(doc: PDFDocument, lines: { text: string; face: TextFace }[]): Promise<TextWriter> {
    const fonts = new Fonts(doc);
    const ready = new Map<string, PDFFont | Picture>();
    for (const { text, face } of lines) {
        const key = keyOf(text, face), line = clean(text);
        if (!ready.has(key)) ready.set(key, (await fonts.find(line, face)) ?? (await pictureOf(doc, line, face)));
    }
    const get = (text: string, face: TextFace) => {
        const found = ready.get(keyOf(text, face));
        if (!found) throw new Error("This line was not prepared for drawing.");
        return found;
    };
    const isFont = (tool: PDFFont | Picture): tool is PDFFont => "widthOfTextAtSize" in tool;
    return {
        width(text, face, size) {
            const tool = get(text, face);
            return isFont(tool) ? tool.widthOfTextAtSize(clean(text), size) : tool.width * size;
        },
        draw(page, text, face, { x, y, size, opacity, rotate = 0 }) {
            const line = clean(text), tool = get(text, face);
            if (!line.trim()) return;
            if (isFont(tool)) return page.drawText(line, { x, y, size, font: tool, color: hexColor(face.color ?? "#000000"), opacity, rotate: degrees(rotate) });
            const angle = (rotate * Math.PI) / 180, cos = Math.cos(angle), sin = Math.sin(angle);
            const dx = -tool.left * size, dy = -tool.below * size;
            page.drawImage(tool.image, { x: x + dx * cos - dy * sin, y: y + dx * sin + dy * cos, width: tool.imageWidth * size, height: tool.imageHeight * size, opacity, rotate: degrees(rotate) });
            const hidden = new HiddenText(doc);
            hidden.draw(page, line, { x, y, size, width: tool.width * size, angle });
            hidden.finish();
        },
    };
}

/** One font for the values in a form, which readers redraw themselves and so need a real font. */
export async function fieldFont(doc: PDFDocument, values: string[]): Promise<PDFFont> {
    const text = clean(values.join(" "));
    const font = await new Fonts(doc).find(text, { font: "sans" });
    if (!font) throw new Error("Form fields can hold Latin, Greek and Cyrillic letters. For other alphabets, flatten the form and use Add text.");
    return font;
}
