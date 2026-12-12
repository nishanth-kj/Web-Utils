import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import {
    languageAlternates,
    localeStaticParams,
    pathForLocale,
    pathFromSlug,
} from "@/lib/locale-url";
import { isIndexablePath, pageSeo } from "@/lib/page-seo";
import { LocalizedJsonLd, renderLocalizedPage } from "@/lib/localized-page";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
    return localeStaticParams();
}

type PageParams = { locale: string; slug?: string[] };

export async function generateMetadata({ params }: { params: Promise<PageParams> }): Promise<Metadata> {
    const { locale, slug } = await params;
    if (!isLocale(locale) || locale === "en") notFound();
    const path = pathFromSlug(slug);
    const noindex = path === "/settings" || path === "/documentation" || path === "/ide";
    if (!isIndexablePath(path) && !noindex) notFound();
    const seo = isIndexablePath(path) ? pageSeo(path, locale) : { title: path.slice(1), description: "" };
    const canonical = pathForLocale(locale, path);
    return {
        title: seo.title,
        description: seo.description || undefined,
        robots: noindex ? { index: false, follow: true } : undefined,
        alternates: {
            canonical,
            languages: isIndexablePath(path) ? languageAlternates(path) : undefined,
        },
        openGraph: seo.description
            ? {
                  title: `${seo.title} | Web Utils`,
                  description: seo.description,
                  url: `https://webutils.site${canonical}`,
              }
            : undefined,
    };
}

export default async function LocalePage({ params }: { params: Promise<PageParams> }) {
    const { locale, slug } = await params;
    if (!isLocale(locale) || locale === "en") notFound();
    const path = pathFromSlug(slug);
    const page = renderLocalizedPage(path, locale);
    if (!page) notFound();
    return (
        <>
            {isIndexablePath(path) ? <LocalizedJsonLd path={path} locale={locale} /> : null}
            {page}
        </>
    );
}
