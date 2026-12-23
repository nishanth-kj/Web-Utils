/** Where to draw over matched words. Boxes lean towards covering too much rather than too little. */

export interface RedactTextRun {
    str: string;
    /** Text matrix in page space: [a, b, c, d, x, y]. */
    transform: number[];
    width: number;
    height: number;
    dir?: string;
    hasEOL?: boolean;
    fontName?: string;
}

export interface RedactBox {
    x: number;
    y: number;
    w: number;
    h: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Patterns for typed words, plus emails and phone numbers. Words separated by a space also match across a line break. */
export function redactPatterns(terms: string[], options: { emails?: boolean; phones?: boolean } = {}): RegExp[] {
    const patterns = terms.map((t) => new RegExp(t.trim().split(/\s+/).map(escape).join("\\s+"), "gi"));
    if (options.emails) patterns.push(/[\w.+-]+@[\w-]+\.[\w.-]+/gi);
    if (options.phones) patterns.push(/\+?\d(?:[^\S\n]|[\d().-]){7,}\d/g);
    return patterns;
}

/**
 * Boxes in viewport coordinates for every match on a page. `viewport` is the pdf.js viewport transform, which accounts for
 * rotation, crop and an origin that is not zero. `measure` returns the relative width of a string in the run's font.
 */
export function redactBoxes(
    runs: RedactTextRun[],
    patterns: RegExp[],
    viewport: number[],
    measure: (text: string, run: RedactTextRun) => number,
    isVertical: (run: RedactTextRun) => boolean = () => false,
): { boxes: RedactBox[]; hits: number } {
    // Joined first, because one word is often split over several runs.
    let text = "";
    const starts = runs.map((run) => {
        const start = text.length;
        text += run.str + (run.hasEOL ? "\n" : "");
        return start;
    });
    const boxes: RedactBox[] = [];
    let hits = 0;
    for (const pattern of patterns) {
        for (const match of text.matchAll(pattern)) {
            if (!match[0]) continue;
            hits++;
            const from = match.index, to = from + match[0].length;
            runs.forEach((run, i) => {
                const a = Math.max(0, from - starts[i]), b = Math.min(run.str.length, to - starts[i]);
                if (a < b) boxes.push(runBox(run, a, b, viewport, measure, isVertical(run)));
            });
        }
    }
    return { boxes, hits };
}

function runBox(run: RedactTextRun, from: number, to: number, viewport: number[], measure: (text: string, run: RedactTextRun) => number, vertical: boolean): RedactBox {
    const [a, b, c, d, x, y] = run.transform;
    const size = Math.hypot(c, d) || run.height || 10;
    const along = Math.hypot(a, b) || 1;
    const u = [a / along, b / along], v = [c / size, d / size];
    let start = 0, end = run.width, bottom = -0.3 * size, top = size;
    if (vertical) {
        [start, end, bottom, top] = [-0.6 * size, 0.6 * size, -Math.max(run.height, size), 0.2 * size];
    } else if (run.dir !== "rtl") {
        const total = measure(run.str, run) || 1;
        // The preview font can differ from the real one, so take the wider of two estimates.
        const at = (n: number) => [(measure(run.str.slice(0, n), run) / total) * run.width, (n / run.str.length) * run.width];
        start = from === 0 ? 0 : Math.min(...at(from));
        end = to === run.str.length ? run.width : Math.max(...at(to));
    }
    const pad = 0.15 * size;
    const corners = [[start - pad, bottom], [end + pad, bottom], [start - pad, top], [end + pad, top]].map(([s, t]) => {
        const px = x + s * u[0] + t * v[0], py = y + s * u[1] + t * v[1];
        return [viewport[0] * px + viewport[2] * py + viewport[4], viewport[1] * px + viewport[3] * py + viewport[5]];
    });
    const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
    const left = Math.min(...xs), upper = Math.min(...ys);
    return { x: left, y: upper, w: Math.max(...xs) - left, h: Math.max(...ys) - upper };
}
