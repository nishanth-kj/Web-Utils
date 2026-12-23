"use client";

import * as React from "react";
import { BookOpen, Search, Settings } from "lucide-react";
import { useRouter } from "next/navigation";

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { LISTED_TOOLS, POPULAR_TOOL_PATHS } from "@/lib/constants/tools";
import { useI18n } from "@/components/layout/locale-provider";
import { useToolSearch, type ToolHit } from "@/hooks/use-tool-search";
import { useRecentTools } from "@/hooks/use-recent-tools";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/** Tool search, also opened with Ctrl K or Cmd K. `compact` shows only the icon. */
export function CommandMenu({ compact = false }: { compact?: boolean }) {
    const [open, setOpen] = React.useState(false);
    const [isMac, setIsMac] = React.useState(false);
    const router = useRouter();
    const { t, hrefFor, toolName } = useI18n();
    const { recentTools } = useRecentTools();
    const search = useToolSearch();
    const [query, setQuery] = React.useState("");
    const typed = open && query.trim() !== "";
    const hits = React.useMemo<ToolHit[]>(() => {
        if (!open) return [];
        if (typed) return search(query, 40);
        // Before anything is typed: the tools used last, or popular ones on a first visit.
        const tools = recentTools.length ? recentTools : POPULAR_TOOL_PATHS.flatMap((path) => LISTED_TOOLS.find((tool) => tool.href === path) ?? []);
        return tools.map((tool) => ({ id: tool.id, name: toolName(tool), href: hrefFor(tool.href), icon: tool.icon, tool, pageId: tool.id }));
    }, [open, typed, query, search, recentTools, toolName, hrefFor]);
    const pages = [
        { href: "/documentation", name: t("sidebar.docs"), icon: BookOpen },
        { href: "/settings", name: t("sidebar.settings"), icon: Settings },
    ].filter(({ name, href }) => typed && `${name} ${href}`.toLowerCase().includes(query.trim().toLowerCase()));

    React.useEffect(() => {
        setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    }, []);

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                e.stopPropagation();
                setOpen((current) => !current);
            }
        };
        // Before the page: code editors use Ctrl K themselves and would keep it.
        document.addEventListener("keydown", down, true);
        return () => document.removeEventListener("keydown", down, true);
    }, []);

    const runCommand = React.useCallback((command: () => void) => {
        setOpen(false);
        setQuery("");
        command();
    }, []);

    return (
        <>
            <Button
                type="button"
                variant={compact ? "ghost" : "outline"}
                size="sm"
                aria-label={t("nav.search")}
                title={compact ? `${t("nav.search")} (${isMac ? "⌘" : "Ctrl "}K)` : undefined}
                onClick={() => setOpen(true)}
                className={cn("h-8 w-8 justify-center px-0", !compact && "text-muted-foreground md:w-56 md:justify-start md:px-3")}
            >
                <Search className="size-4" />
                <span className={cn("hidden flex-1 text-start text-sm font-normal", !compact && "md:inline")}>
                    {t("nav.search")}
                </span>
                <Kbd className={cn("ml-auto hidden", !compact && "md:inline-flex")}>
                    {isMac ? "⌘" : "Ctrl"}K
                </Kbd>
            </Button>
            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                title={t("command.title")}
                description={t("command.description")}
                shouldFilter={false}
            >
                <CommandInput placeholder={t("nav.search")} value={query} onValueChange={setQuery} />
                <CommandList>
                    {hits.length + pages.length === 0 ? <CommandEmpty>{t("command.empty")}</CommandEmpty> : null}
                    {pages.length > 0 ? (
                        <CommandGroup heading={t("command.pages")}>
                            {pages.map(({ href, name, icon: Icon }) => (
                                <CommandItem key={href} value={href} onSelect={() => runCommand(() => router.push(hrefFor(href)))}>
                                    <Icon className="size-4" />
                                    <span>{name}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    ) : null}
                    {hits.length > 0 ? (
                        <CommandGroup heading={typed || recentTools.length === 0 ? undefined : t("home.recent")}>
                            {hits.map(({ id, name, group, href, icon: Icon, tool }) => (
                                <CommandItem
                                    key={id}
                                    value={id}
                                    onSelect={() =>
                                        runCommand(() => {
                                            if (tool && tool.status !== "Available") toast.message(`${name} ${t("status.comingSoon")}`);
                                            else router.push(href);
                                        })
                                    }
                                >
                                    {Icon ? <Icon className="size-4" /> : null}
                                    <span className="truncate">{name}</span>
                                    {group ? <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">{group}</span> : null}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    ) : null}
                </CommandList>
            </CommandDialog>
        </>
    );
}
