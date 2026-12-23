"use client";

import { usePathname } from "next/navigation";
import { CommandMenu } from "@/components/layout/command-menu";
import { FavoriteToggle } from "@/components/layout/favorite-toggle";
import { FullScreenToggle } from "@/components/layout/full-screen-toggle";
import { GithubLinks } from "@/components/layout/github-links";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useI18n } from "@/components/layout/locale-provider";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { toolByPath, useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

const SURFACE = "flex items-center gap-1 rounded-xl border bg-card/95 p-1 shadow-md backdrop-blur";

/** Opens the list of tools, in a tool that hides the navbar. */
export function SiteMenuButton({ className }: { className?: string }) {
    const { t } = useI18n();
    const { isMobile, open, openMobile } = useSidebar();
    return (
        <SidebarTrigger
            className={cn("size-8 shrink-0 text-muted-foreground hover:text-foreground", className)}
            aria-label={(isMobile ? openMobile : open) ? t("sidebar.close") : t("sidebar.open")}
        />
    );
}

/**
 * The navbar's buttons, for a tool that hides the navbar (NO_NAVBAR_PATHS). The tool places
 * them in its own toolbar, or over its canvas with `floating`.
 */
export function SiteButtons({ floating = false, className }: { floating?: boolean; className?: string }) {
    const tool = toolByPath(usePathname());
    const { isFavorite, setFavorite } = useFavorites();
    const links = (
        <>
            {tool ? <FavoriteToggle isFavorite={isFavorite(tool.id)} onToggle={() => setFavorite(tool.id, !isFavorite(tool.id))} /> : null}
            <GithubLinks className={cn("hidden", floating ? "sm:flex" : "xl:flex")} />
            <LanguageSwitcher />
        </>
    );
    const view = (
        <>
            <CommandMenu compact />
            <ThemeToggle />
            <FullScreenToggle />
        </>
    );
    if (floating) {
        return (
            <div className={cn("flex items-center gap-1.5", className)}>
                <div className={SURFACE}>{links}</div>
                <div className={SURFACE}>{view}</div>
            </div>
        );
    }
    return (
        <div className={cn("ml-auto flex shrink-0 items-center gap-1", className)}>
            <div className="hidden items-center gap-1 md:flex">{links}</div>
            {view}
        </div>
    );
}
