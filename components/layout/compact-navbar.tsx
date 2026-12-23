"use client";

import { usePathname } from "next/navigation";
import { useI18n } from "@/components/layout/locale-provider";
import { SiteButtons, SiteMenuButton } from "@/components/layout/site-buttons";
import { getBreadcrumbs } from "@/lib/seo/breadcrumbs";

/** The slim navbar of COMPACT_NAVBAR_PATHS: menu, tool name and the site's buttons. */
export function CompactNavbar() {
    const { locale } = useI18n();
    const name = getBreadcrumbs(usePathname(), locale).at(-1)?.label;
    return (
        <header className="z-40 flex h-11 shrink-0 items-center gap-2 border-b bg-background px-2 sm:px-3">
            <SiteMenuButton />
            <p className="min-w-0 truncate text-sm font-semibold">{name}</p>
            <SiteButtons />
        </header>
    );
}
