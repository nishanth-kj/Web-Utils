"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { SiteButtons, SiteMenuButton } from "@/components/layout/site-buttons";
import { useSidebar } from "@/components/ui/sidebar";
import { getBreadcrumbs } from "@/lib/seo/breadcrumbs";
import { useI18n } from "@/components/layout/locale-provider";
import { cn } from "@/lib/utils";

/** The same bar on every page except NO_NAVBAR_PATHS, which show its buttons in their own toolbar. */
export function Navbar() {
    const pathname = usePathname();
    const { hrefFor, locale } = useI18n();
    const breadcrumbs = getBreadcrumbs(pathname, locale);
    const current = breadcrumbs.at(-1);
    const { open } = useSidebar();

    return (
        <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-2 backdrop-blur-xl sm:px-3">
            {/* The open sidebar has its own logo and close button. */}
            <SiteMenuButton className={cn(open && "md:hidden")} />
            <Link
                href={hrefFor("/")}
                aria-label="Web Utils"
                className={cn("flex shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring", open && "md:hidden")}
            >
                <Logo className="size-7 shrink-0" />
                <span className={cn("text-sm font-semibold tracking-tight", current && "hidden md:inline")}>Web Utils</span>
            </Link>

            {current ? (
                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
                    {breadcrumbs.map((crumb) => (
                        <React.Fragment key={crumb.href}>
                            <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground/50 md:block rtl:rotate-180" />
                            {crumb === current ? (
                                <span className="truncate font-medium">{crumb.label}</span>
                            ) : (
                                <Link href={crumb.href} className="hidden shrink-0 text-muted-foreground transition-colors hover:text-foreground md:inline">
                                    {crumb.label}
                                </Link>
                            )}
                        </React.Fragment>
                    ))}
                </nav>
            ) : null}

            <SiteButtons navbar />
        </header>
    );
}
