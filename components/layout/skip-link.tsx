"use client";

import { useI18n } from "@/components/layout/locale-provider";

/** First thing keyboard users reach: jumps past the menus to the page. */
export function SkipLink() {
    const { t } = useI18n();
    return (
        <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[300] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
            {t("nav.skipToContent")}
        </a>
    );
}
