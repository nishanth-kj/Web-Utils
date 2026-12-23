import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalogEntry } from "@/lib/catalog";
import { TOOL_SUITES, searchSuiteTools, suiteForTool, suiteMatches, suiteToolHref, toolSuite } from "@/lib/catalog/tool-suites";
import { IMPLEMENTED_CATALOG_SLUGS } from "@/lib/constants/tools";
import { parseFavorites } from "@/lib/favorites";

const root = process.cwd();
const redirects = new Map(
    readFileSync(join(root, "public/_redirects"), "utf8")
        .split(/\r?\n/)
        .filter((line) => line.startsWith("/"))
        .map((line) => {
            const [from, to, status] = line.split(/\s+/);
            return [from, { to, status }] as const;
        }),
);
const tools = TOOL_SUITES.flatMap((suite) => suite.tools.map((tool) => ({ suite, tool })));

describe("tool suites", () => {
    it("lists each tool once, with its own description", () => {
        expect(new Set(tools.map(({ tool }) => tool.id)).size).toBe(tools.length);
        expect(new Set(tools.map(({ tool }) => tool.description)).size).toBe(tools.length);
        for (const { tool } of tools) {
            expect(tool.description.length, tool.id).toBeGreaterThan(20);
            expect(tool.description, tool.id).not.toMatch(/runs in your browser\. Files stay on this device/);
        }
    });

    it("has a working page for every suite and a panel for every tool", () => {
        for (const suite of TOOL_SUITES) {
            expect(IMPLEMENTED_CATALOG_SLUGS.has(suite.slug), suite.slug).toBe(true);
            const panels = readFileSync(join(root, "app", suite.slug, "_components/panels.tsx"), "utf8");
            const keys = [...panels.matchAll(/^ {4}"([a-z0-9-]+)": dynamic/gm)].map((match) => match[1]);
            expect(keys.sort(), suite.slug).toEqual(suite.tools.map((tool) => tool.id).sort());
        }
    });

    it("redirects every old page to its tool", () => {
        for (const { suite, tool } of tools) {
            expect(redirects.get(`/${tool.id}`), tool.id).toEqual({ to: suiteToolHref(suite.slug, tool.id), status: "301" });
            expect(existsSync(join(root, "app", tool.id)), tool.id).toBe(false);
            expect(catalogEntry(tool.id), tool.id).toBeUndefined();
        }
    });

    it("finds tools by every word of a query", () => {
        const suite = toolSuite("encoder-decoder");
        expect(searchSuiteTools(suite, "").length).toBe(suite.tools.length);
        expect(searchSuiteTools(suite, "html decoder").map((tool) => tool.id)).toContain("html-entity-decoder");
        expect(searchSuiteTools(suite, "zzzz")).toEqual([]);
        expect(suiteForTool("regex-tester")?.slug).toBe("regex-tools");
        expect(() => toolSuite("missing")).toThrow();
        expect(suiteMatches("/code-formatter", "jsx")).toBe(true);
        expect(suiteMatches("/regex-tools", "jsx")).toBe(false);
        expect(suiteMatches("/draw", "jsx")).toBe(false);
    });

    it("keeps favorites saved before a tool moved", () => {
        const saved = JSON.stringify(["catalog-regex-tester", "catalog-regex-escape", "editor"]);
        expect(parseFavorites(saved, ["catalog-regex-tools", "editor"])).toEqual(["catalog-regex-tools", "editor"]);
    });
});
