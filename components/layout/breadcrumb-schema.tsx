"use client";

import { usePathname } from "next/navigation";
import { useI18n } from "@/components/layout/locale-provider";
import { JsonLdSchema } from "@/components/seo/schema";
import { getBreadcrumbs } from "@/lib/seo/breadcrumbs";

/** Breadcrumbs for search engines, on pages with and without the navbar. */
export function BreadcrumbSchema() {
    const { t, hrefFor, locale } = useI18n();
    const breadcrumbs = getBreadcrumbs(usePathname(), locale);
    if (!breadcrumbs.length) return null;
    return (
        <JsonLdSchema
            type="BreadcrumbList"
            data={{
                itemListElement: [{ label: t("nav.home"), href: hrefFor("/") }, ...breadcrumbs].map((crumb, index) => ({
                    "@type": "ListItem",
                    position: index + 1,
                    name: crumb.label,
                    item: `https://webutils.site${crumb.href}`,
                })),
            }}
        />
    );
}
