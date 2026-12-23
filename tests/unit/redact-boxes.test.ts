import { describe, expect, it } from "vitest";
import { redactBoxes, redactPatterns, type RedactBox, type RedactTextRun } from "@/lib/pdf/redact-boxes";

const run = (str: string, x: number, y: number, over: Partial<RedactTextRun> = {}): RedactTextRun => ({ str, transform: [10, 0, 0, 10, x, y], width: str.length * 5, height: 10, ...over });
const even = (text: string) => text.length;
const covers = (b: RedactBox, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** pdf.js viewport transforms for a 200 × 400 page. */
const UPRIGHT = [1, 0, 0, -1, 0, 400];

describe("redactBoxes", () => {
    it("covers the match and leaves the rest of the line", () => {
        const { boxes, hits } = redactBoxes([run("Call Ada now", 20, 300)], redactPatterns(["ada"]), UPRIGHT, even);
        expect(hits).toBe(1);
        expect(covers(boxes[0], 45, 97)).toBe(true);
        expect(covers(boxes[0], 60, 97)).toBe(true);
        expect(covers(boxes[0], 25, 97)).toBe(false);
        expect(covers(boxes[0], 75, 97)).toBe(false);
    });

    it("follows a page whose origin is not zero", () => {
        const [box] = redactBoxes([run("Ada", 20, 300)], redactPatterns(["Ada"]), [1, 0, 0, -1, 28, 430], even).boxes;
        expect(covers(box, 48, 128)).toBe(true);
        expect(covers(box, 63, 128)).toBe(true);
    });

    it("follows rotated pages and rotated text", () => {
        const [page] = redactBoxes([run("Ada", 20, 300)], redactPatterns(["Ada"]), [0, 1, 1, 0, 0, 0], even).boxes;
        expect(covers(page, 302, 20) && covers(page, 302, 35)).toBe(true);
        const [text] = redactBoxes([run("Ada", 20, 300, { transform: [0, 10, -10, 0, 20, 300] })], redactPatterns(["Ada"]), UPRIGHT, even).boxes;
        expect(covers(text, 17, 100) && covers(text, 17, 85)).toBe(true);
    });

    it("finds words split over runs and lines", () => {
        const runs = [run("Ada Love", 20, 300), run("lace", 60, 300, { hasEOL: true }), run("Byron", 20, 280)];
        const { boxes, hits } = redactBoxes(runs, redactPatterns(["lovelace byron"]), UPRIGHT, even);
        expect(hits).toBe(1);
        expect(boxes).toHaveLength(3);
    });

    it("takes the wider estimate when letter widths are uncertain", () => {
        const narrow = (text: string) => [...text].reduce((n, ch) => n + (ch === "i" ? 1 : 4), 0);
        const [box] = redactBoxes([run("iiiiAdaiiii", 0, 300)], redactPatterns(["ada"]), UPRIGHT, narrow).boxes;
        expect(box.x).toBeLessThanOrEqual(11);
        expect(box.x + box.w).toBeGreaterThanOrEqual(44);
    });

    it("covers whole right-to-left and vertical runs", () => {
        const [rtl] = redactBoxes([run("abc def", 20, 300, { dir: "rtl" })], redactPatterns(["def"]), UPRIGHT, even).boxes;
        expect(covers(rtl, 20, 97) && covers(rtl, 55, 97)).toBe(true);
        const [vertical] = redactBoxes([run("abc", 20, 300, { width: 10, height: 30 })], redactPatterns(["b"]), UPRIGHT, even, () => true).boxes;
        expect(covers(vertical, 20, 100) && covers(vertical, 20, 130)).toBe(true);
    });

    it("matches emails and phones, but not numbers on separate lines", () => {
        const patterns = redactPatterns([], { emails: true, phones: true });
        expect(redactBoxes([run("ada@example.com +1 (415) 555-2671", 0, 0)], patterns, UPRIGHT, even).hits).toBe(2);
        expect(redactBoxes([run("1234", 0, 20, { hasEOL: true }), run("56789", 0, 0)], patterns, UPRIGHT, even).hits).toBe(0);
    });
});
