import { beginText, endText, PDFHexString, popGraphicsState, pushGraphicsState, setFontAndSize, setTextMatrix, showText, type PDFDocument, type PDFName, type PDFPage, type PDFRef } from "pdf-lib";

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/** Characters in the order they appear from left to right, which is how PDF readers expect them stored. */
export function visualOrder(text: string): string {
    if (!RTL.test(text)) return text;
    const reversed = [...text].reverse().join("");
    // Numbers and Latin words keep their own direction inside right-to-left text.
    return reversed.replace(/[0-9A-Za-z][0-9A-Za-z.,:/@_-]*[0-9A-Za-z]/g, (run) => [...run].reverse().join(""));
}

const PER_FONT = 255;

/**
 * Words that take up space but show nothing, laid over a picture of the same words so it can be searched and copied.
 * The font has empty shapes and only says which letter each code means, so it works for every language.
 */
export class HiddenText {
    private fonts: { ref: PDFRef; codes: Map<number, number> }[] = [];
    private names = new Map<PDFPage, Map<PDFRef, PDFName>>();

    constructor(private doc: PDFDocument) {}

    private code(char: number): { ref: PDFRef; code: number } {
        for (const { ref, codes } of this.fonts) {
            const known = codes.get(char);
            if (known) return { ref, code: known };
        }
        let last = this.fonts.at(-1);
        if (!last || last.codes.size === PER_FONT) this.fonts.push((last = { ref: this.doc.context.nextRef(), codes: new Map() }));
        last.codes.set(char, last.codes.size + 1);
        return { ref: last.ref, code: last.codes.size };
    }

    /** Stretch `text` over `width`, starting on the baseline at (x, y). */
    draw(page: PDFPage, text: string, { x, y, size, width, angle = 0 }: { x: number; y: number; size: number; width: number; angle?: number }) {
        const chars = [...visualOrder(text.normalize("NFC"))].map((ch) => this.code(ch.codePointAt(0)!));
        if (!chars.length || !(size > 0) || !(width > 0)) return;
        // Every code is half the font size wide.
        const squeeze = width / (chars.length * size * 0.5);
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const names = this.names.get(page) ?? new Map<PDFRef, PDFName>();
        this.names.set(page, names);
        page.pushOperators(pushGraphicsState(), beginText());
        for (let i = 0; i < chars.length; ) {
            const { ref } = chars[i];
            let end = i;
            while (end < chars.length && chars[end].ref === ref) end++;
            let name = names.get(ref);
            if (!name) names.set(ref, (name = page.node.newFontDictionary("Hidden", ref)));
            const along = i * size * 0.5 * squeeze;
            page.pushOperators(
                setFontAndSize(name, size),
                setTextMatrix(cos * squeeze, sin * squeeze, -sin, cos, x + along * cos, y + along * sin),
                showText(PDFHexString.of(chars.slice(i, end).map((c) => c.code.toString(16).padStart(2, "0")).join(""))),
            );
            i = end;
        }
        page.pushOperators(endText(), popGraphicsState());
    }

    /** Write the fonts. Call once, after the last word. */
    finish() {
        const { context } = this.doc;
        if (!this.fonts.length) return;
        const blank = context.register(context.stream("500 0 d0"));
        for (const { ref, codes } of this.fonts) {
            const pairs = [...codes].map(([char, code]) => {
                const units = String.fromCodePoint(char).split("").map((u) => u.charCodeAt(0).toString(16).padStart(4, "0")).join("");
                return `<${code.toString(16).padStart(2, "0")}> <${units}>`;
            });
            const blocks: string[] = [];
            for (let i = 0; i < pairs.length; i += 100) blocks.push(`${Math.min(100, pairs.length - i)} beginbfchar\n${pairs.slice(i, i + 100).join("\n")}\nendbfchar`);
            const map = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName /Hidden-Text def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n${blocks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
            context.assign(ref, context.obj({
                Type: "Font",
                Subtype: "Type3",
                FontBBox: [0, 0, 500, 1000],
                FontMatrix: [0.001, 0, 0, 0.001, 0, 0],
                FirstChar: 1,
                LastChar: codes.size,
                Widths: Array.from({ length: codes.size }, () => 500),
                CharProcs: { blank },
                Encoding: { Type: "Encoding", Differences: [1, ...Array.from({ length: codes.size }, () => "blank")] },
                Resources: {},
                ToUnicode: context.register(context.flateStream(map)),
            }));
        }
    }
}
