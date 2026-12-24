import type { ComponentType, ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { absoluteUrl, isLocalizedPath, pathForLocale } from "@/lib/i18n/locale-url";
import { isIndexablePath, pageSeo } from "@/lib/i18n/page-seo";
import { FORMAT_ROUTES, type Format } from "@/lib/constants/formats";
import { FormatToolPage } from "@/components/format-tool/format-tool";
import { PageTextProvider } from "@/components/layout/page-text";
import { pageText, uiPhrases } from "@/lib/i18n/page-text";
import { translatePage } from "./translate-page";

const ROUTE_FORMATS: Record<string, Format> = Object.fromEntries(
    Object.entries(FORMAT_ROUTES).map(([format, route]) => [route, format as Format]),
);

export function LocalizedJsonLd({ path, locale }: { path: string; locale: Locale }) {
    const seo = pageSeo(path, locale);
    const url = absoluteUrl(pathForLocale(locale, path));
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: `${seo.title} | Web Utils`,
        description: seo.description,
        url,
        inLanguage: locale === "zh" ? "zh-Hans" : locale,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    };
    return (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    );
}

export async function renderLocalizedPage(path: string, locale: Locale): Promise<ReactNode> {
    const text = pageText(locale);
    const phrases = uiPhrases(locale, path);
    const translated = (page: ReactNode) =>
        text && phrases ? <PageTextProvider phrases={phrases}>{translatePage(page, locale, text)}</PageTextProvider> : page;

    const format = ROUTE_FORMATS[path];
    if (format) {
        const heading = pageSeo(path, locale).title;
        // Called, not rendered, so that its markup can be translated.
        return text ? translated(FormatToolPage({ format, heading })) : <FormatToolPage format={format} heading={heading} />;
    }

    if (!isLocalizedPath(path)) return null;

    const slug = path.slice(1);
    const { default: Page } = (slug
        ? await import(`@/app/${slug}/page`)
        : await import("@/app/page-client")) as { default: ComponentType };

    // Indexed pages are plain markup. Home, settings and the like are client components, which translate themselves.
    if (!text || !slug || !isIndexablePath(path)) return translated(<Page />);
    return translated((Page as () => ReactNode)());
}
