import { MetadataRoute } from "next";
import { SEARCH_CATALOG_SLUGS } from "@/lib/catalog/search-pages";
import {
    INDEXABLE_PATHS,
    INDEXED_LOCALES,
    INFO_ROUTES,
    TOOL_ROUTES,
    absoluteUrl,
    languageAlternatesAbsolute,
    pathForLocale,
} from "@/lib/i18n/locale-url";

export const dynamic = "force-static";

function priorityFor(path: string): number {
    if (path === "/") return 1;
    if ((TOOL_ROUTES as readonly string[]).includes(path)) return 0.8;
    if ((INFO_ROUTES as readonly string[]).includes(path)) return 0.4;
    return 0.5;
}

function changeFrequencyFor(path: string): "weekly" | "monthly" {
    return (INFO_ROUTES as readonly string[]).includes(path) ? "monthly" : "weekly";
}

export default function sitemap(): MetadataRoute.Sitemap {
    const localized = INDEXABLE_PATHS.flatMap((path) =>
        INDEXED_LOCALES.map((locale) => ({
            url: absoluteUrl(pathForLocale(locale, path)),
            changeFrequency: changeFrequencyFor(path),
            priority: priorityFor(path),
            ...(INDEXED_LOCALES.length > 1 ? { alternates: { languages: languageAlternatesAbsolute(path) } } : {}),
        })),
    );
    // Catalog tools are English-only. Those outside this list are noindex and stay out.
    const catalog = [...SEARCH_CATALOG_SLUGS].map((slug) => ({
        url: absoluteUrl(`/${slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
    }));
    return [...localized, ...catalog];
}
