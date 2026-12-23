import { describe, expect, it } from "vitest";
import { pageCuts, tablesHtml, textHtml } from "@/lib/pdf/html-pages";
import { delimitedRows, openKind } from "@/lib/pdf/open";

describe("converted documents", () => {
    it("moves a page cut above any line it would run through", () => {
        expect(pageCuts(250, 100, [{ y: 95, h: 10 }, { y: 92, h: 5 }, { y: 180, h: 20 }])).toEqual([0, 92, 180, 250]);
        expect(pageCuts(80, 100, [])).toEqual([0, 80]);
        // Something taller than a page still has to be cut.
        expect(pageCuts(250, 100, [{ y: 0, h: 250 }])).toEqual([0, 100, 200, 250]);
    });

    it("starts a new page at every forced break", () => {
        expect(pageCuts(250, 100, [], [60, 250])).toEqual([0, 60, 160, 250]);
        expect(pageCuts(90, 100, [], [30, 60, 90])).toEqual([0, 30, 60, 90]);
    });

    it("keeps whole cells and every sheet, and escapes them", () => {
        const long = "x".repeat(200);
        const html = tablesHtml([{ name: "A & B", rows: [["Name"], [long, "<b>"]] }, { name: "Empty", rows: [[""]] }, { name: "Two", rows: [["1"]] }]);
        expect(html).toContain("<h2>A &amp; B</h2>");
        expect(html).toContain(long);
        expect(html).toContain("&lt;b&gt;");
        expect(html).toContain("<h2>Two</h2>");
        expect(html).not.toContain("Empty");
        expect(textHtml("a\n\n<i>")).toContain("a\n\n&lt;i&gt;");
    });

    it("finds the separator of a table file", async () => {
        const rows = (text: string) => delimitedRows(new TextEncoder().encode(text));
        expect(await rows("a,b\r\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
        expect(await rows("a;b\n1,5;2")).toEqual([["a", "b"], ["1,5", "2"]]);
        expect(await rows("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    });

    it("accepts the picture formats a browser can draw", () => {
        expect(["a.webp", "a.svg", "a.gif", "a.avif"].map((name) => openKind({ name }))).toEqual(["picture", "picture", "picture", "picture"]);
        expect(() => openKind({ name: "a.exe" })).toThrow(/cannot be opened/);
    });
});
