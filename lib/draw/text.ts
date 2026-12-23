import { isShape, type DrawElement, type DrawFont } from "@/lib/draw/elements";

/** Width of one line of text. The browser measures with a canvas; tests pass their own. */
export type Measure = (text: string, fontSize: number, font: DrawFont) => number;

export const LINE_HEIGHT = 1.3;
export const LABEL_PADDING = 10;

/** Break text into lines no wider than `width`. Words that don't fit on a line of their own are split. */
export function wrapText(text: string, width: number, measure: (line: string) => number): string[] {
    const lines: string[] = [];
    for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
        if (measure(paragraph) <= width) {
            lines.push(paragraph);
            continue;
        }
        let line = "";
        for (const word of paragraph.split(/(?<=\s)/)) {
            if (!line || measure((line + word).trimEnd()) <= width) line += word;
            else {
                lines.push(line.trimEnd());
                line = word;
            }
            while (measure(line.trimEnd()) > width) {
                const letters = Array.from(line);
                let fits = 1;
                while (fits < letters.length && measure(letters.slice(0, fits + 1).join("")) <= width) fits++;
                if (fits >= letters.length) break;
                lines.push(letters.slice(0, fits).join(""));
                line = letters.slice(fits).join("");
            }
        }
        lines.push(line.trimEnd());
    }
    return lines;
}

/** Room for a label inside a shape. Diamonds and ellipses taper, so they have less. */
export function labelWidth(el: DrawElement): number {
    const share = el.type === "diamond" ? 0.5 : el.type === "ellipse" ? 0.71 : 1;
    return Math.max(10, el.w * share - LABEL_PADDING * 2);
}

export function textLines(el: DrawElement, measure: Measure): string[] {
    if (!el.text) return [];
    const width = isShape(el) ? labelWidth(el) : el.fixedWidth ? el.w : Infinity;
    // A hair of slack, so text measured again after rounding does not wrap differently.
    return wrapText(el.text, width + 0.5, (line) => measure(line, el.fontSize, el.font));
}

/** Fit the element to its text: a text element takes the text's size, a shape only grows taller. */
export function fitText(el: DrawElement, measure: Measure): DrawElement {
    if (el.type === "text") {
        const lines = textLines({ ...el, text: el.text || " " }, measure);
        const h = lines.length * el.fontSize * LINE_HEIGHT;
        if (el.fixedWidth) return el.h === h ? el : { ...el, h };
        const w = Math.max(10, ...lines.map((line) => measure(line, el.fontSize, el.font)));
        if (w === el.w && h === el.h) return el;
        // Grow away from the side the text is aligned to.
        const share = el.align === "left" ? 0 : el.align === "center" ? 0.5 : 1;
        return { ...el, w, h, x: el.x + (el.w - w) * share };
    }
    if (!isShape(el) || !el.text) return el;
    const share = el.type === "diamond" ? 0.5 : el.type === "ellipse" ? 0.71 : 1;
    const h = (textLines(el, measure).length * el.fontSize * LINE_HEIGHT + LABEL_PADDING * 2) / share;
    return h > el.h ? { ...el, h } : el;
}
