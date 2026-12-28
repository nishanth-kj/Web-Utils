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
 * The site's buttons, the same ones in the same order everywhere: in the navbar, over a canvas
 * (`floating`), or in the toolbar of a tool without a navbar (NO_NAVBAR_PATHS).
 */
export function SiteButtons({ floating = false, navbar = false, className }: { floating?: boolean; navbar?: boolean; className?: string }) {
    const tool = toolByPath(usePathname());
    const { toolName } = useI18n();
    const { isFavorite, setFavorite } = useFavorites();
    const links = (
        <>
            {tool ? <FavoriteToggle name={toolName(tool)} isFavorite={isFavorite(tool.id)} onToggle={() => setFavorite(tool.id, !isFavorite(tool.id))} /> : null}
            <GithubLinks className={cn("hidden", floating || navbar ? "sm:flex" : "xl:flex")} />
            <LanguageSwitcher />
        </>
    );
    const view = (
        <>
            <CommandMenu />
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
            <div className={cn("items-center gap-1", navbar ? "flex" : "hidden md:flex")}>{links}</div>
            {view}
        </div>
    );
}
