import { describe, expect, it } from "vitest";
import { CATALOG_CATEGORY_IDS, TOOLBOX_CATALOG } from "@/lib/catalog/categories";
import { TOOL_SUITES } from "@/lib/catalog/tool-suites";
import { IMPLEMENTED_CATALOG_SLUGS, TOOLS, TOOL_CATEGORIES } from "@/lib/constants/tools";

describe("toolbox catalog", () => {
    it("lists at least 650 unique tools with original copy", () => {
        const slugs = TOOLBOX_CATALOG.map((entry) => entry.slug);
        const inSuites = TOOL_SUITES.flatMap((suite) => suite.tools.map((tool) => tool.id));
        expect(slugs.length + inSuites.length).toBeGreaterThanOrEqual(650);
        expect(new Set([...slugs, ...inSuites]).size).toBe(slugs.length + inSuites.length);
        const blob = JSON.stringify(TOOLBOX_CATALOG);
        expect(blob).not.toMatch(/jellykit|openjellykit|open jellykit/i);
        for (const entry of TOOLBOX_CATALOG) {
            expect(CATALOG_CATEGORY_IDS).toContain(entry.category);
            expect(entry.name.length).toBeGreaterThan(1);
            expect(entry.description).toMatch(/browser|device/i);
        }
    });

    it("registers catalog tools in the homepage list", () => {
        expect(TOOLS.length).toBeGreaterThan(IMPLEMENTED_CATALOG_SLUGS.size);
        expect(TOOL_CATEGORIES.some((category) => category.id === "pdf")).toBe(true);
        for (const slug of IMPLEMENTED_CATALOG_SLUGS) {
            const tool = TOOLS.find((item) => item.href === `/${slug}`);
            expect(tool, slug).toBeTruthy();
            expect(tool?.status).toBe("Available");
        }
    });
});
