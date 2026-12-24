import { describe, expect, it } from "vitest";
import { isAdsInventoryPath, isCatalogPath, isThinCatalogPath, robotsForPath } from "@/lib/catalog";
import { IMPLEMENTED_CATALOG_SLUGS, LISTED_TOOLS, TOOLS } from "@/lib/constants/tools";
import { SEARCH_CATALOG_SLUGS } from "@/lib/catalog/search-pages";
import { INDEXED_LOCALES, localeFromPathname } from "@/lib/i18n/locale-url";
import { TOOLBOX_CATALOG } from "@/lib/catalog/categories";
import sitemap from "@/app/sitemap";
import { generateMetadata } from "@/app/[locale]/[[...slug]]/page";
import { TOOL_SEO_CONTENT } from "@/lib/seo/tool-seo-content";

// Google Publisher Policies: no ads on screens "without publisher-content or with low-value
// content" or "under construction". These guard the site-wide rules that keep it eligible.
describe("AdSense readiness", () => {
    it("gives every indexable, ad-eligible catalog tool real help content", () => {
        const thinButIndexable = TOOLBOX_CATALOG.map((entry) => `/${entry.slug}`).filter(
            (path) => !isThinCatalogPath(path) && !TOOL_SEO_CONTENT[path],
        );
        expect(thinButIndexable, "add a TOOL_SEO_CONTENT entry (what, steps, errors, FAQ) for these").toEqual([]);
    });

    it("only marks working tools as dedicated, indexable pages", () => {
        // Core routes that share a catalog slug (json-formatter, svg-viewer, …) are not catalog pages.
        const placeholders = TOOLBOX_CATALOG.filter((entry) => {
            const path = `/${entry.slug}`;
            return isCatalogPath(path) && !isThinCatalogPath(path) && !IMPLEMENTED_CATALOG_SLUGS.has(entry.slug);
        }).map((entry) => entry.slug);
        expect(placeholders).toEqual([]);
    });

    it("never serves ads on Coming Soon placeholders", () => {
        const comingSoon = TOOLS.filter((tool) => tool.status !== "Available" && tool.id.startsWith("catalog-"));
        expect(comingSoon.filter((tool) => isAdsInventoryPath(tool.href)).map((tool) => tool.href)).toEqual([]);
    });

    it("keeps half-translated pages out of the sitemap, search and ads", async () => {
        const urls = sitemap().map((entry) => entry.url);
        expect(urls).toContain("https://webutils.site/json-formatter");
        expect(urls).toContain("https://webutils.site/hi/json-formatter");
        const languages = new Set(urls.map((url) => localeFromPathname(new URL(url).pathname) ?? "en"));
        expect([...languages].sort()).toEqual([...INDEXED_LOCALES].sort());
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: "fr", slug: ["json-formatter"] }) });
        expect(metadata.robots).toEqual({ index: false, follow: true });
        expect(metadata.alternates?.languages).toBeUndefined();
        expect(isAdsInventoryPath("/fr/json-formatter")).toBe(false);
        expect(isAdsInventoryPath("/fr")).toBe(false);
        expect(isAdsInventoryPath("/hi/json-formatter")).toBe(true);
        expect(isAdsInventoryPath("/json-formatter")).toBe(true);
    });

    it("offers search engines only the chosen catalog tools, and shows ads only there", () => {
        const urls = new Set(sitemap().map((entry) => entry.url));
        const listed = TOOLBOX_CATALOG.map((entry) => `/${entry.slug}`).filter(
            (path) => isCatalogPath(path) && urls.has(`https://webutils.site${path}`),
        );
        expect(listed.map((path) => path.slice(1)).sort()).toEqual([...SEARCH_CATALOG_SLUGS].sort());
        for (const slug of SEARCH_CATALOG_SLUGS) {
            expect(IMPLEMENTED_CATALOG_SLUGS.has(slug), slug).toBe(true);
            expect(robotsForPath(`/${slug}`), slug).toMatchObject({ index: true });
            expect(isAdsInventoryPath(`/${slug}`), slug).toBe(true);
        }
        expect(robotsForPath("/photo-effects")).toEqual({ index: false, follow: true });
        expect(isAdsInventoryPath("/photo-effects")).toBe(false);
    });

    it("lists only working tools in navigation", () => {
        expect(LISTED_TOOLS.length).toBeGreaterThan(50);
        expect(LISTED_TOOLS.every((tool) => tool.status === "Available")).toBe(true);
    });
});
