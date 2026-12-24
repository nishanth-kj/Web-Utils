import { LOCALES, type Locale, isLocale } from "@/lib/i18n";
import { suiteForTool, suiteToolHref } from "@/lib/catalog/tool-suites";
import { TOOLS } from "@/lib/constants/tools";

export const SITE_ORIGIN = "https://webutils.site";

export const TOOL_ROUTES = TOOLS
    .filter((tool) => !tool.id.startsWith("catalog-") && tool.href !== "/ide")
    .map((tool) => tool.href);

export const INFO_ROUTES = [
    "/docs",
    "/about",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
] as const;

export const INDEXABLE_PATHS = ["/", ...TOOL_ROUTES, ...INFO_ROUTES] as const;

export type IndexablePath = (typeof INDEXABLE_PATHS)[number];

/**
 * Languages whose pages search engines may index. The other languages translate the
 * menus and titles but still show the tool pages mostly in English, which Google treats
 * as duplicate, low-value content: they work for visitors but are noindex, carry no ads
 * and stay out of the sitemap and hreflang. Add a language only once the full page text
 * (body, help and info pages) is translated.
 */
export const INDEXED_LOCALES: readonly Locale[] = ["en", "hi", "es"];

export function isIndexedLocale(locale: Locale): boolean {
    return INDEXED_LOCALES.includes(locale);
}

const LOCALE_PREFIX_PATHS = new Set<string>([...INDEXABLE_PATHS, "/settings", "/documentation", "/ide"]);

export function isLocalizedPath(path: string): boolean {
    return LOCALE_PREFIX_PATHS.has(path);
}

/** hreflang uses zh-Hans; the URL prefix stays /zh. */
export function hreflangCode(locale: Locale): string {
    return locale === "zh" ? "zh-Hans" : locale;
}

export function localeFromPathname(pathname: string): Locale | null {
    const segment = pathname.split("/").filter(Boolean)[0];
    if (isLocale(segment) && segment !== "en") return segment;
    return null;
}

export function stripLocalePrefix(pathname: string): string {
    const locale = localeFromPathname(pathname);
    if (!locale) return pathname || "/";
    const rest = pathname.slice(locale.length + 1);
    return rest.length > 0 ? rest : "/";
}

export function pathForLocale(locale: Locale, path: string): string {
    const canonical = path.startsWith("/") ? path : `/${path}`;
    const slug = canonical.slice(1);
    if (slug && !slug.includes("/") && !LOCALE_PREFIX_PATHS.has(canonical) && !isLocale(slug)) {
        return canonical;
    }
    if (locale === "en") return canonical;
    return canonical === "/" ? `/${locale}` : `/${locale}${canonical}`;
}

export function absoluteUrl(path: string): string {
    return `${SITE_ORIGIN}${path === "/" ? "" : path}`;
}

/** hreflang map of every indexed language, plus x-default (English). */
export function languageAlternates(path: string): Record<string, string> {
    const canonical = stripLocalePrefix(path);
    const languages: Record<string, string> = {
        "x-default": pathForLocale("en", canonical),
    };
    for (const locale of INDEXED_LOCALES) {
        languages[hreflangCode(locale)] = pathForLocale(locale, canonical);
    }
    return languages;
}

export function languageAlternatesAbsolute(path: string): Record<string, string> {
    const relative = languageAlternates(path);
    return Object.fromEntries(
        Object.entries(relative).map(([code, href]) => [code, absoluteUrl(href)]),
    );
}

/** True when a path has translated copies under /<locale>/. */
export function hasLocaleVariants(path: string): boolean {
    const canonical = stripLocalePrefix(path);
    return pathForLocale("es", canonical) !== canonical;
}

export function metadataAlternates(path: string) {
    const canonical = stripLocalePrefix(path);
    // Pages indexed only in English get no hreflang map: there is no other version to point at.
    if (INDEXED_LOCALES.length < 2 || !hasLocaleVariants(canonical)) return { canonical: pathForLocale("en", canonical) };
    return {
        canonical: pathForLocale("en", canonical),
        languages: languageAlternates(canonical),
    };
}

export const RANKING_LOCALES = LOCALES.filter((locale) => locale.id !== "en").map((locale) => locale.id);

/** Indexed routes plus chrome pages that still need a locale URL for the switcher. */
export const LOCALIZED_PATHS = [...INDEXABLE_PATHS, "/settings", "/documentation", "/ide"] as const;

/** Tool pages that exist only in English, such as /base64 (catalog tools). */
const ENGLISH_ONLY_PATHS = new Set(
    TOOLS.map((tool) => tool.href).filter((href) => /^\/[^/]+$/.test(href) && !LOCALE_PREFIX_PATHS.has(href)),
);

/**
 * For a URL like /fr/base64, whose tool has no French page, the English page
 * to send the visitor to. A tool that moved into a suite opens there, as
 * /encoder-decoder?tool=base64. Null for any other URL.
 */
export function englishFallbackPath(pathname: string): string | null {
    if (!localeFromPathname(pathname)) return null;
    const rest = stripLocalePrefix(pathname).replace(/\/+$/, "");
    const suite = suiteForTool(rest.slice(1));
    if (suite) return suiteToolHref(suite.slug, rest.slice(1));
    return ENGLISH_ONLY_PATHS.has(rest) ? rest : null;
}

let localeStaticParamsCache: { locale: string; slug: string[] }[] | undefined;

export function localeStaticParams(): { locale: string; slug: string[] }[] {
    if (localeStaticParamsCache) return localeStaticParamsCache;
    const params: { locale: string; slug: string[] }[] = [];
    // `next dev` with output: "export" fails with a 500 on any path missing
    // here, so in dev the English-only tools are listed too and their page
    // redirects to the English URL. The export leaves them out (no extra
    // files); there the 404 page does the same redirect.
    const paths = process.env.NODE_ENV === "development" ? [...LOCALIZED_PATHS, ...ENGLISH_ONLY_PATHS] : LOCALIZED_PATHS;
    for (const locale of RANKING_LOCALES) {
        for (const path of paths) {
            params.push({
                locale,
                slug: path === "/" ? [] : path.slice(1).split("/"),
            });
        }
    }
    localeStaticParamsCache = params;
    return params;
}

export function pathFromSlug(slug?: string[]): string {
    if (!slug || slug.length === 0) return "/";
    return `/${slug.join("/")}`;
}
