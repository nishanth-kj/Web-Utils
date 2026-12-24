"use client";

import { usePathname } from "next/navigation";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbSchema } from "@/components/layout/breadcrumb-schema";
import { CompactNavbar } from "@/components/layout/compact-navbar";
import { Navbar } from "@/components/layout/navbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { LocaleProvider } from "@/components/layout/locale-provider";
import { SkipLink } from "@/components/layout/skip-link";
import { DoodleBackground } from "@/components/layout/doodle-background";
import { CookieConsent } from "@/components/consent/cookie-consent";
import { useRecordRecentTool } from "@/hooks/use-recent-tools";
import { COMPACT_NAVBAR_PATHS, NO_NAVBAR_PATHS } from "@/lib/constants/tool-chrome";
import { stripLocalePrefix } from "@/lib/i18n/locale-url";
import { toolByPath } from "@/hooks/use-favorites";

export function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const path = stripLocalePrefix(pathname);
    useRecordRecentTool(path);

    return (
        <LocaleProvider>
            <SkipLink />
            <SidebarProvider
                defaultOpen={!toolByPath(pathname)}
                className="h-svh max-h-svh min-h-0 overflow-hidden"
            >
                <AppSidebar />
                <BreadcrumbSchema />
                <SidebarInset className="min-h-0 min-w-0 overflow-hidden bg-background">
                    {NO_NAVBAR_PATHS.has(path) ? null : <DoodleBackground quiet={path !== "/"} />}
                    {NO_NAVBAR_PATHS.has(path) ? null : COMPACT_NAVBAR_PATHS.has(path) ? <CompactNavbar /> : <Navbar />}
                    <div
                        id="main-content"
                        tabIndex={-1}
                        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden outline-none custom-scrollbar"
                    >
                        {children}
                    </div>
                </SidebarInset>
                <CookieConsent />
            </SidebarProvider>
        </LocaleProvider>
    );
}
