import { describe, expect, it } from "vitest";
import { addRecentTool, MAX_RECENT_TOOLS, parseRecentTools } from "@/lib/recent-tools";

describe("recent tools", () => {
    it("puts the newest first without repeats, and drops the oldest", () => {
        expect(addRecentTool(["/a", "/b"], "/b")).toEqual(["/b", "/a"]);
        const many = Array.from({ length: 10 }, (_, i) => `/${i}`).reduce<string[]>(addRecentTool, []);
        expect(many).toHaveLength(MAX_RECENT_TOOLS);
        expect(many[0]).toBe("/9");
    });

    it("ignores damaged data", () => {
        expect(parseRecentTools(null)).toEqual([]);
        expect(parseRecentTools("{oops")).toEqual([]);
        expect(parseRecentTools('{"a":1}')).toEqual([]);
        expect(parseRecentTools('["/a",4]')).toEqual(["/a"]);
    });
});
