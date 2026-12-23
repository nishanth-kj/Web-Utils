/** Lines of text on a displayed page, for snapping highlights and editing words in place. */

import type { TextStyle } from "@/lib/pdf/page-edits";

export interface TextRun {
    str: string;
    transform: number[];
    width: number;
    fontName: string;
}

export interface RunFont {
    family?: string;
    /** The font's own name, such as "ABCDEF+Arial-BoldMT". */
    name?: string;
    bold?: boolean;
    italic?: boolean;
}

/** One line in one font. Positions are percent of the displayed page, from the top left. */
export interface PageLine {
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
    baseline: number;
    /** Font size in points. */
    size: number;
    font: TextStyle["font"];
    bold: boolean;
    italic: boolean;
}

export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

function looks(font: RunFont): Pick<PageLine, "font" | "bold" | "italic"> {
    const name = `${font.name ?? ""} ${font.family ?? ""}`;
    return {
        font: /mono|courier|consol/i.test(name) ? "mono" : /sans/i.test(name) ? "sans" : /serif|times|georgia|garamond|roman|minion|cambria/i.test(name) ? "serif" : "sans",
        bold: font.bold || /bold|black|heavy|semibold/i.test(name),
        italic: font.italic || /italic|oblique/i.test(name),
    };
}

/** Join runs that sit side by side on one baseline. Text that is not level on the displayed page is left out. */
export function pageLines(runs: TextRun[], viewport: { transform: number[]; width: number; height: number }, fontOf: (name: string) => RunFont): PageLine[] {
    const v = viewport.transform;
    const lines: { fontName: string; left: number; right: number; base: number; size: number; text: string }[] = [];
    for (const run of runs) {
        if (!run.str) continue;
        const [a, b, c, d, e, f] = run.transform;
        const dx = v[0] * a + v[2] * b, dy = v[1] * a + v[3] * b;
        if (dx <= 0 || Math.abs(dy) > Math.abs(dx) * 0.02) continue;
        const size = Math.hypot(c, d);
        const left = v[0] * e + v[2] * f + v[4], base = v[1] * e + v[3] * f + v[5];
        const last = lines.at(-1);
        const gap = last ? left - last.right : 0;
        const joins = last && Math.abs(last.base - base) < size * 0.1 && Math.abs(last.size - size) < 0.2 && gap > -size * 0.3 && gap < size * 0.8;
        if (joins && (!run.str.trim() || last.fontName === run.fontName)) {
            if (gap > size * 0.15 && !last.text.endsWith(" ") && !run.str.startsWith(" ")) last.text += " ";
            last.text += run.str;
            if (run.str.trim()) last.right = left + run.width;
        } else if (run.str.trim()) lines.push({ fontName: run.fontName, left, right: left + run.width, base, size, text: run.str });
    }
    const pw = 100 / viewport.width, ph = 100 / viewport.height;
    const placed = lines.map((l) => ({
        text: l.text.trimEnd(),
        x: l.left * pw,
        y: (l.base - l.size * 0.95) * ph,
        w: (l.right - l.left) * pw,
        h: l.size * 1.22 * ph,
        baseline: l.base * ph,
        size: Math.round(l.size * 10) / 10,
        ...looks(fontOf(l.fontName)),
    }));
    // A line drawn on top of an earlier one is its replacement, so only the later one counts.
    return placed.filter((l, i) => !placed.slice(i + 1).some((over) => overlap(l, over) > 0.6));
}

/** How much of the smaller box the two share, from 0 to 1. */
function overlap(a: Box, b: Box): number {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? (w * h) / Math.min(a.w * a.h, b.w * b.h) : 0;
}

/** Boxes over the text a drag from `a` to `b` passes across, one per line. */
export function snapToText(lines: PageLine[], a: [number, number], b: [number, number]): Box[] {
    const [start, end] = a[1] <= b[1] ? [a, b] : [b, a];
    const middle = (l: PageLine) => l.y + l.h / 2;
    const hit = lines.filter((l) => middle(l) >= start[1] - l.h / 2 && middle(l) <= end[1] + l.h / 2);
    if (!hit.length) return [];
    const first = Math.min(...hit.map(middle)), last = Math.max(...hit.map(middle));
    return hit.flatMap((l) => {
        const top = middle(l) - first < l.h * 0.4, bottom = last - middle(l) < l.h * 0.4;
        // On one line, use the drag itself; over several, run from the start of the drag to its end like a text selection.
        const from = top && bottom ? Math.min(a[0], b[0]) : top ? start[0] : 0;
        const to = top && bottom ? Math.max(a[0], b[0]) : bottom ? end[0] : 100;
        const x = Math.max(l.x, from), right = Math.min(l.x + l.w, to);
        return right - x > 0.2 ? [{ x, y: l.y, w: right - x, h: l.h }] : [];
    });
}

/** The colour behind some text and the colour of the text, from the pixels around it. `blank` means nothing shows there. */
export function sampleColors(pixels: Uint8ClampedArray): { background: string; ink: string; blank: boolean } {
    const counts = new Map<number, number>();
    for (let i = 0; i < pixels.length; i += 4) {
        const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const parts = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];
    const background = [...counts].sort((p, q) => q[1] - p[1])[0]?.[0] ?? 0xffffff;
    const back = parts(background);
    let ink = background, best = -1;
    for (const c of counts.keys()) {
        const distance = parts(c).reduce((sum, n, i) => sum + (n - back[i]) ** 2, 0);
        if (distance > best) [ink, best] = [c, distance];
    }
    const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
    return { background: hex(background), ink: best < 1000 ? "#000000" : hex(ink), blank: best < 100 };
}
