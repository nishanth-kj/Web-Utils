import { describe, expect, it } from "vitest";
import {
    catalogMetadata,
    catalogStaticSlugs,
    isAdsInventoryPath,
    isCatalogPath,
    isThinCatalogPath,
    robotsForPath,
} from "@/lib/catalog";
import { toolMetadata } from "@/lib/seo/tool-seo";
import robots from "@/app/robots";
import { catalogSpec } from "@/lib/catalog/kind";
import { suiteForTool } from "@/lib/catalog/tool-suites";
import { runCatalogTool } from "@/lib/catalog/ops";
import { LOCALES } from "@/lib/i18n";
import { IMPLEMENTED_CATALOG_SLUGS, TOOLS } from "@/lib/constants/tools";

describe("catalog tools", () => {
    it("keeps locale ids and dedicated pages out of generated slugs", () => {
        const slugs = catalogStaticSlugs();
        expect(slugs).not.toContain("pdf-editor");
        expect(slugs).not.toContain("svg-tools");
        expect(slugs.filter((slug) => IMPLEMENTED_CATALOG_SLUGS.has(slug))).toEqual([]);
        for (const locale of LOCALES) {
            expect(slugs).not.toContain(locale.id);
        }
        expect(isCatalogPath("/health-calculators")).toBe(true);
        expect(isCatalogPath("/editor")).toBe(false);
        expect(isCatalogPath("/es")).toBe(false);
    });

    it("keeps dedicated catalog tools available and the rest coming soon", () => {
        const catalogTools = TOOLS.filter((tool) => tool.id.startsWith("catalog-"));
        expect(catalogTools.length).toBeGreaterThan(50);
        const ready = catalogTools.filter((tool) => tool.status === "Available");
        const soon = catalogTools.filter((tool) => tool.status === "Coming Soon");
        expect(ready.every((tool) => IMPLEMENTED_CATALOG_SLUGS.has(tool.href.slice(1)))).toBe(true);
        expect(soon.filter((tool) => IMPLEMENTED_CATALOG_SLUGS.has(tool.href.slice(1)))).toEqual([]);
        expect(ready.length).toBe(IMPLEMENTED_CATALOG_SLUGS.size);
    });

    it("gives every catalog slug a SoftwareApplication layout", async () => {
        const { readdirSync, existsSync, readFileSync } = await import("node:fs");
        const { join } = await import("node:path");
        const app = join(process.cwd(), "app");
        const slugs = catalogStaticSlugs();
        const missing: string[] = [];
        for (const slug of slugs.slice(0, slugs.length)) {
            const layout = join(app, slug, "layout.tsx");
            if (!existsSync(layout)) {
                missing.push(slug);
                continue;
            }
            const source = readFileSync(layout, "utf8");
            if (!source.includes("ToolSeoLayout") && !source.includes("SoftwareApplication")) {
                missing.push(slug);
            }
        }
        expect(missing, missing.slice(0, 8).join(", ")).toEqual([]);
        const sample = readFileSync(join(app, "health-calculators", "layout.tsx"), "utf8");
        expect(sample).toContain("ToolSeoLayout");
        expect(sample).toContain("featureList");
        expect(sample).toContain('path: "/health-calculators"');
        expect(readdirSync(app).length).toBeGreaterThan(100);
        for (const slug of ["ai-image-checker", "api-client", "pdf-editor", "json-formatter", "typing-speed-test", "uml"]) {
            const source = readFileSync(join(app, slug, "layout.tsx"), "utf8");
            expect(source, slug).toContain("ToolSeoLayout");
            expect(source, slug).toContain("featureList");
        }
    });

    it("runs text and calculator catalog ops locally", async () => {
        expect(catalogSpec("word-counter").ui).toBe("text");
        expect(catalogSpec("bmi-calculator").ui).toBe("form");
        const words = await runCatalogTool("word-counter", { files: [], text: "one two three", fields: {} });
        expect(words.text).toMatch(/words/i);
        const bmi = await runCatalogTool("bmi-calculator", { files: [], text: "", fields: { a: "70", b: "175" } });
        expect(bmi.text).toMatch(/22\.9/);
        const reversed = await runCatalogTool("reverse-text", { files: [], text: "abc", fields: {} });
        expect(reversed.text).toBe("cba");
    });

    it("keeps Coming Soon catalog pages out of search and ads", () => {
        // Every slug still served by the generic catalog route is a thin Coming Soon page.
        for (const slug of catalogStaticSlugs()) {
            expect(isThinCatalogPath(`/${slug}`), slug).toBe(true);
            expect(catalogMetadata(slug).robots, slug).toMatchObject({ index: false, follow: false });
            expect(isAdsInventoryPath(`/${slug}`), slug).toBe(false);
        }
        expect(isThinCatalogPath("/svg-tools")).toBe(false);
        expect(isThinCatalogPath("/word-counter")).toBe(false);
        expect(isThinCatalogPath("/editor")).toBe(false);
        expect(isThinCatalogPath("/")).toBe(false);
        expect(robotsForPath("/svg-tools")).toEqual({ index: false, follow: true });
        expect(catalogMetadata("word-counter").robots).toMatchObject({ index: true, follow: true });
        expect(
            toolMetadata({
                path: "/editor",
                title: "Editor",
                description: "Code editor",
                keywords: ["editor"],
                applicationCategory: "DeveloperApplication",
                featureList: ["Edit code"],
            }).robots,
        ).toMatchObject({ index: true, follow: true });
        for (const slug of catalogStaticSlugs()) {
            expect(
                toolMetadata({
                    path: `/${slug}`,
                    title: "Coming soon",
                    description: "Coming soon",
                    keywords: [slug],
                    applicationCategory: "UtilitiesApplication",
                    featureList: ["Coming soon"],
                }).robots,
                slug,
            ).toMatchObject({ index: false, follow: false });
        }
        expect(isAdsInventoryPath("/")).toBe(true);
        expect(isAdsInventoryPath("/word-counter")).toBe(true);
        expect(isAdsInventoryPath("/editor")).toBe(true);
        expect(isAdsInventoryPath("/svg-tools")).toBe(false);
        expect(isAdsInventoryPath("/settings")).toBe(false);
        const rules = robots().rules;
        const rule = Array.isArray(rules) ? rules[0] : rules;
        const disallow = rule.disallow;
        const disallowed = Array.isArray(disallow) ? disallow : [disallow];
        // noindex pages must stay crawlable so Google can read their meta tag.
        for (const slug of catalogStaticSlugs()) expect(disallowed).not.toContain(`/${slug}`);
        expect(disallowed).not.toContain("/settings");
        expect(disallowed).not.toContain("/documentation");
        expect(disallowed).not.toContain("/word-counter");
        expect(disallowed).not.toContain("/editor");
    });

    it("gives each catalog tool its own page component", async () => {
        const { existsSync, readFileSync } = await import("node:fs");
        const { join } = await import("node:path");
        for (const [id, component] of [["uppercase", "UppercasePage"], ["bmi-calculator", "BmiCalculatorPage"], ["reverse-text", "ReverseTextPage"]]) {
            const suite = suiteForTool(id)?.slug;
            expect(suite, id).toBeDefined();
            const dir = join(process.cwd(), "app", suite!, "_components");
            expect(existsSync(join(dir, `${id}.tsx`)), id).toBe(true);
            expect(readFileSync(join(dir, "panels.tsx"), "utf8")).toContain(`import("./${id}").then((m) => m.${component})`);
            expect(readFileSync(join(process.cwd(), "app", suite!, "page.tsx"), "utf8")).not.toContain("CatalogToolPage");
        }
        const { uppercase } = await import("@/lib/tools/text");
        const { bmiCalculator } = await import("@/lib/tools/calc");
        expect(uppercase("abc")).toBe("ABC");
        expect(bmiCalculator({ a: "70", b: "175" })).toMatch(/22\.9/);
    });
});
