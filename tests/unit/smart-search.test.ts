import { describe, expect, it } from "vitest";
import { TOOL_SUITES } from "@/lib/catalog/tool-suites";
import { LISTED_TOOLS, POPULAR_TOOL_PATHS } from "@/lib/constants/tools";
import { createSearchIndex, smartSearch, typoDistance } from "@/lib/smart-search";

const index = createSearchIndex(LISTED_TOOLS.map((tool) => ({ value: tool.href, name: tool.name, keywords: tool.href, text: tool.description, boost: POPULAR_TOOL_PATHS.includes(tool.href) })));
const top = (query: string, count = 3) => smartSearch(index, query, count);

describe("smart search", () => {
    it("counts typos, with swapped letters as one", () => {
        expect(typoDistance("json", "json", 2)).toBe(0);
        expect(typoDistance("jsno", "json", 2)).toBe(1);
        expect(typoDistance("pasword", "password", 2)).toBe(1);
        expect(typoDistance("cat", "elephant", 2)).toBe(3);
    });

    it.each([
        ["json", "/json-formatter"],
        ["jsn formater", "/json-formatter"],
        ["jsonformatter", "/json-formatter"],
        ["qr", "/qr"],
        ["pdf edtor", "/pdf-editor"],
        ["photo editor", "/image-editor"],
        ["pasword", "/password"],
        ["circut", "/circuit"],
        ["how to draw", "/draw"],
        ["uml diagarm", "/uml"],
    ])("finds %s", (query, href) => {
        expect(top(query)).toContain(href);
    });

    it("gives nothing for nonsense or an empty box", () => {
        expect(top("zzqxwv")).toEqual([]);
        expect(top("   ")).toEqual([]);
    });

    it("answers quickly with every tool in it", () => {
        const all = createSearchIndex([
            ...LISTED_TOOLS.map((tool) => ({ value: tool.id, name: tool.name, text: tool.description })),
            ...TOOL_SUITES.flatMap((suite) => suite.tools.map((tool) => ({ value: tool.id, name: tool.name, text: tool.description }))),
        ]);
        const start = performance.now();
        for (let i = 0; i < 20; i++) smartSearch(all, "convrt imgae to pdf");
        expect((performance.now() - start) / 20).toBeLessThan(60);
    });
});
