"use client";

import React, { Fragment, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Flame, Heart, History, LayoutGrid, List } from "lucide-react";
import { HomeClocks } from "@/app/_components/home-clocks";
import { HomeSearch } from "@/app/_components/home-search";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/ads/ad-slot";
import { AdsCard } from "@/components/ads/ads-card";
import { CATEGORY_ICONS, type Tool, TOOL_CATEGORIES, LISTED_TOOLS, POPULAR_TOOL_PATHS, sortToolsByAccess } from "@/lib/constants/tools";
import { cn } from "@/lib/utils";
import { FavoriteToggle } from "@/components/layout/favorite-toggle";
import { useI18n } from "@/components/layout/locale-provider";
import { useText } from "@/components/layout/page-text";
import { RequestTool } from "@/components/layout/request-tool";
import { SponsorSection } from "@/components/layout/sponsor-section";
import { useAnimatedNumber } from "@/hooks/use-animated-number";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useToolSearch } from "@/hooks/use-tool-search";
import { useRecentTools } from "@/hooks/use-recent-tools";
import { useFavorites } from "@/hooks/use-favorites";
import {
    HOME_DEFAULT_CATEGORY,
    HOME_INITIAL_TOOLS,
    HOME_PAGE_TOOLS,
    showsFavoritesFirst,
    sliceToolGroups,
} from "@/lib/visible-tools";

const Footer = dynamic(() => import("@/components/layout/footer"));

/** One ad after the first group of tools, then after every third. */
const HOME_AD_EVERY = 3;

const HOME_CATEGORIES = TOOL_CATEGORIES.filter((category) => LISTED_TOOLS.some((tool) => tool.category === category.id));

/** The ones most people come for. The rest are one click away. */
const MAIN_CATEGORIES = ["pdf", "images", "audio", "developer", "text", "data"];
/** Shown on a first visit, until there are recently used tools to show instead. */
const POPULAR_TOOLS = POPULAR_TOOL_PATHS.flatMap((path) => LISTED_TOOLS.find((tool) => tool.href === path) ?? []);
const CATEGORY_CHIP = "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors";

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";

export default function ToolsListingPage() {
    const { hrefFor, t, toolName, categoryLabel, categoryDescription } = useI18n();
    const [searchQuery, setSearchQuery] = useState("");
    const deferredQuery = useDeferredValue(searchQuery);
    const [activeCategory, setActiveCategory] = useState(HOME_DEFAULT_CATEGORY);
    const [visibleCount, setVisibleCount] = useState(HOME_INITIAL_TOOLS);
    const [view, setView] = useLocalStorage("home-view", "cards");
    const compact = view === "list";
    const [showAllCategories, setShowAllCategories] = useState(false);
    const shortCategories = HOME_CATEGORIES.filter(({ id }) => MAIN_CATEGORIES.includes(id));
    const barRef = useRef<HTMLDivElement>(null);
    const [stuck, setStuck] = useState(false);
    // The search bar is see-through until the tools scroll under it.
    useEffect(() => {
        const scroller = document.getElementById("main-content");
        const bar = barRef.current;
        if (!scroller || !bar) return;
        const check = () => setStuck(scroller.scrollTop > 0 && bar.getBoundingClientRect().top <= scroller.getBoundingClientRect().top + 1);
        check();
        scroller.addEventListener("scroll", check, { passive: true });
        return () => scroller.removeEventListener("scroll", check);
    }, []);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const { recentTools, clearRecentTools } = useRecentTools();
    const hasRecent = recentTools.length > 0;
    const QuickIcon = hasRecent ? History : Flame;
    const { isFavorite, setFavorite, favoriteTools } = useFavorites();

    const searchTools = useToolSearch();
    /** Where each matching tool ranks, or null when nothing is typed. */
    const ranks = useMemo(() => {
        if (!deferredQuery.trim()) return null;
        return new Map(searchTools(deferredQuery).map(({ pageId }, rank) => [pageId, rank] as const).reverse());
    }, [deferredQuery, searchTools]);

    const filteredTools = useMemo(() => {
        return LISTED_TOOLS.filter((tool: Tool) => {
            if (ranks && !ranks.has(tool.id)) return false;
            if (activeCategory === "favorites") return isFavorite(tool.id);
            // Favorites get their own first section here, so the list below holds the other tools.
            if (showsFavoritesFirst(activeCategory) && isFavorite(tool.id)) return false;
            if (activeCategory === "ready") return tool.status === "Available";
            return activeCategory === "all" || tool.category === activeCategory;
        });
    }, [ranks, activeCategory, isFavorite]);

    const visibleFavorites = useMemo(() => {
        if (!showsFavoritesFirst(activeCategory)) return [];
        return favoriteTools.filter((tool) => (activeCategory !== "ready" || tool.status === "Available") && (!ranks || ranks.has(tool.id)));
    }, [activeCategory, ranks, favoriteTools]);

    // Every tool until a category or a search narrows the list.
    const toolCount =
        activeCategory === HOME_DEFAULT_CATEGORY && !deferredQuery.trim() ? LISTED_TOOLS.length : filteredTools.length + visibleFavorites.length;

    const groupedTools = useMemo(() => {
        const rank = (tool: Tool) => ranks?.get(tool.id) ?? 0;
        const groups = TOOL_CATEGORIES.map((category) => {
            const tools = filteredTools.filter((tool) => tool.category === category.id);
            return { ...category, tools: ranks ? tools.sort((a, b) => rank(a) - rank(b)) : sortToolsByAccess(tools) };
        }).filter((category) => category.tools.length > 0);
        // While searching, the category with the best match comes first.
        return ranks ? groups.sort((a, b) => rank(a.tools[0]) - rank(b.tools[0])) : groups;
    }, [filteredTools, ranks]);

    const windowed = useMemo(
        () => sliceToolGroups(groupedTools, visibleCount),
        [groupedTools, visibleCount],
    );

    const loadMore = useCallback(() => {
        setVisibleCount((count) => count + HOME_PAGE_TOOLS);
    }, []);

    const resetWindow = () => setVisibleCount(HOME_INITIAL_TOOLS);

    const selectCategory = (id: string) => {
        setActiveCategory(id);
        resetWindow();
    };

    const clearFilters = () => {
        setSearchQuery("");
        setActiveCategory(HOME_DEFAULT_CATEGORY);
        resetWindow();
        searchInputRef.current?.focus();
    };

    return (
        <main className="flex flex-col">
            <div className="relative isolate">
                <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
                    <section className="mx-auto flex max-w-4xl flex-col items-center text-center">
                        <SponsorSection variant="pill" className="mb-5" />
                        <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.05]">{t("home.title")}</h1>
                        <p className="mt-3 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
                            {t("home.subtitle")}
                        </p>
                        <div
                            role="group"
                            aria-label={t("home.categories")}
                            className={cn("mt-5 flex max-w-full gap-1.5", showAllCategories ? "flex-wrap justify-center" : "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}
                        >
                            {(showAllCategories ? HOME_CATEGORIES : shortCategories).map((category) => {
                                const Icon = CATEGORY_ICONS[category.id];
                                const active = activeCategory === category.id;
                                return (
                                    <button
                                        key={category.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => selectCategory(active ? HOME_DEFAULT_CATEGORY : category.id)}
                                        className={cn(CATEGORY_CHIP, active ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-accent")}
                                    >
                                        <Icon className="size-3.5" aria-hidden />
                                        {categoryLabel(category.id)}
                                    </button>
                                );
                            })}
                            {showAllCategories ? null : (
                                <button type="button" aria-expanded={false} title={t("home.categories")} onClick={() => setShowAllCategories(true)} className={cn(CATEGORY_CHIP, "bg-card text-muted-foreground hover:bg-accent hover:text-foreground")}>
                                    +{HOME_CATEGORIES.length - shortCategories.length}
                                    <span className="sr-only">{t("home.categories")}</span>
                                </button>
                            )}
                        </div>
                    </section>

                    <div ref={barRef} className={cn("sticky top-0 z-20 mt-5 -mx-4 px-4 py-3 sm:-mx-6 sm:px-6 before:pointer-events-none before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:transition-colors", stuck && "before:border-b before:border-border before:bg-background/90 before:backdrop-blur-xl")}>
                    <HomeSearch
                        inputRef={searchInputRef}
                        value={searchQuery}
                        onChange={(value) => {
                            setSearchQuery(value);
                            resetWindow();
                        }}
                    />
                    </div>

                    {deferredQuery.trim() ? null : (
                        <section aria-labelledby="quick-tools" className="mt-3">
                            <div className="mb-2 flex h-8 items-center justify-between gap-4">
                                <h2 id="quick-tools" className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <QuickIcon className="size-4 text-muted-foreground" aria-hidden />
                                    {hasRecent ? t("home.recent") : t("home.popular")}
                                </h2>
                                {hasRecent ? (
                                    <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={clearRecentTools}>
                                        {t("home.recentClear")}
                                    </Button>
                                ) : null}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {(hasRecent ? recentTools : POPULAR_TOOLS).map((tool) => (
                                    <Link key={tool.id} href={hrefFor(tool.href)} className="inline-flex h-10 max-w-full items-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-accent">
                                        <tool.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                        <span className="truncate">{toolName(tool)}</span>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                    <div className="mt-8 space-y-4">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <ToolCount count={toolCount} />
                        <span className="hidden h-1 w-1 rounded-full bg-border sm:inline-block" />
                        <div className="order-last w-full sm:order-none sm:w-auto"><HomeClocks /></div>
                        <div className="ml-auto flex rounded-lg border p-0.5">
                            {([["cards", LayoutGrid, t("home.viewCards")], ["list", List, t("home.viewList")]] as const).map(([id, Icon, label]) => (
                                <button
                                    key={id}
                                    type="button"
                                    title={label}
                                    aria-label={label}
                                    aria-pressed={compact === (id === "list")}
                                    onClick={() => setView(id)}
                                    className={cn("grid size-7 place-items-center rounded-md transition-colors", compact === (id === "list") ? "bg-muted text-foreground" : "hover:text-foreground")}
                                >
                                    <Icon className="size-4" />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                        <FilterChip
                            label={t("home.all")}
                            active={activeCategory === "all"}
                            onClick={() => selectCategory("all")}
                        />
                        <FilterChip
                            label={t("home.ready")}
                            active={activeCategory === "ready"}
                            onClick={() => selectCategory("ready")}
                        />
                        <FilterChip
                            label={t("nav.favorites")}
                            active={activeCategory === "favorites"}
                            onClick={() => selectCategory("favorites")}
                        />
                    </div>
                    </div>

                    <div className="mt-6 space-y-12 pb-8">
                        {groupedTools.length === 0 && visibleFavorites.length === 0 ? (
                            <div className="rounded-2xl border border-dashed bg-muted/20 px-6 py-16 text-center">
                                <p className="text-sm font-medium text-foreground">{t("home.noMatch")}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {t("home.tryDifferent")}
                                </p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="mt-5"
                                    onClick={clearFilters}
                                >
                                    {t("home.clearFilters")}
                                </Button>
                            </div>
                        ) : (
                            <>
                                {visibleFavorites.length > 0 ? (
                                    <section aria-labelledby="category-favorites">
                                        <div className="mb-4 flex items-end justify-between gap-4">
                                            <div>
                                                <h2
                                                    id="category-favorites"
                                                    className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground"
                                                >
                                                    <Heart className="size-3.5 fill-current" />
                                                    {t("nav.favorites")}
                                                </h2>
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    {t("home.favoritesHint")}
                                                </p>
                                            </div>
                                            <span className="text-xs tabular-nums text-muted-foreground">
                                                {visibleFavorites.length}
                                            </span>
                                        </div>
                                        <div className={GRID}>
                                            {visibleFavorites.map((tool) => (
                                                <ToolCard
                                                    key={`fav-${tool.id}`}
                                                    tool={tool}
                                                    isFavorite={isFavorite(tool.id)}
                                                    onToggleFavorite={setFavorite}
                                                compact={compact}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                ) : null}
                                {windowed.groups.map((category, index) => (
                                <Fragment key={category.id}>
                                <section aria-labelledby={`category-${category.id}`}>
                                    <div className="mb-4 flex items-end justify-between gap-4">
                                        <div>
                                            <h2
                                                id={`category-${category.id}`}
                                                className="text-lg font-semibold tracking-tight text-foreground"
                                            >
                                                {categoryLabel(category.id)}
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {categoryDescription(category.id)}
                                            </p>
                                        </div>
                                        <span className="text-xs tabular-nums text-muted-foreground">
                                            {groupedTools.find((group) => group.id === category.id)?.tools.length ??
                                                category.tools.length}
                                        </span>
                                    </div>
                                    <div className={GRID}>
                                        {category.tools.map((tool) => (
                                            <ToolCard
                                                key={tool.id}
                                                tool={tool}
                                                isFavorite={isFavorite(tool.id)}
                                                onToggleFavorite={setFavorite}
                                                compact={compact}
                                            />
                                        ))}
                                    </div>
                                </section>
                                {index % HOME_AD_EVERY === 0 ? <AdSlot /> : null}
                                </Fragment>
                                ))}
                                <LoadMoreSentinel
                                    hasMore={windowed.hasMore}
                                    remaining={Math.max(0, windowed.total - visibleCount)}
                                    onVisible={loadMore}
                                />
                            </>
                        )}
                    </div>

                    <SponsorSection className="mt-4" />

                    <AdsCard
                        variant="horizontal"
                        className="mt-4 mb-8"
                        href={hrefFor("/about")}
                        title={t("home.adsTitle")}
                        description={t("home.adsDescription")}
                        ctaLabel={t("home.adsCta")}
                    />
                </div>
            </div>
            <RequestTool />
            <div className="mt-auto">
                <Footer />
            </div>
        </main>
    );
}

/** Owns the animation so only the number re-renders, not the whole tool list. */
function ToolCount({ count }: { count: number }) {
    const { t } = useI18n();
    const shown = useAnimatedNumber(count);
    return (
        <span className="tabular-nums">
            <span aria-hidden>{t("home.toolCount", { count: String(shown) })}</span>
            <span role="status" className="sr-only">{t("home.toolCount", { count: String(count) })}</span>
        </span>
    );
}

// Owns the per-second tick so only this badge re-renders, not the whole
// tool list.

function LoadMoreSentinel({
    hasMore,
    remaining,
    onVisible,
}: {
    hasMore: boolean;
    remaining: number;
    onVisible: () => void;
}) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!hasMore) return;
        const node = ref.current;
        if (!node) return;
        const root = document.getElementById("main-content");
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) onVisible();
            },
            { root, rootMargin: "600px 0px", threshold: 0 },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [hasMore, onVisible, remaining]);

    if (!hasMore) return null;
    return (
        <div ref={ref} className="flex justify-center py-6">
            <Button type="button" variant="outline" size="sm" onClick={onVisible}>
                +{remaining}
            </Button>
        </div>
    );
}

function FilterChip({
    label,
    active,
    onClick,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors",
                active
                    ? "border-foreground/15 bg-foreground text-background"
                    : "border-transparent bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
        >
            {label}
        </button>
    );
}

const ToolCard = React.memo(function ToolCard({
    tool,
    isFavorite,
    onToggleFavorite,
    compact,
}: {
    tool: Tool;
    compact: boolean;
    isFavorite: boolean;
    onToggleFavorite: (id: string, next: boolean) => void;
}) {
    const { hrefFor, t, toolName, toolDescription, categoryLabel } = useI18n();
    const tx = useText();
    const description = tx(tool.description);
    const available = tool.status === "Available";
    const className = cn(
        "tool-card group flex flex-col rounded-xl border border-border bg-card transition-colors hover:border-foreground/15 hover:bg-accent/40",
        compact ? "p-2.5" : "p-5",
        !available && "cursor-default opacity-90",
    );
    const title = (
        <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground">
                <tool.icon className="size-4" />
            </div>
            <h3 className="text-[15px] font-semibold tracking-tight text-foreground">{toolName(tool)}</h3>
        </div>
    );
    const details = (
        <>
            <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {description === tool.description ? toolDescription(tool) : description}
            </p>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>{categoryLabel(tool.category)}</span>
                {available ? (
                    <ArrowUpRight className="size-3.5 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                ) : (
                    <span className="text-[10px] uppercase tracking-wide">{t("home.listed")}</span>
                )}
            </div>
        </>
    );

    return (
        <div className={className}>
            <div className={cn("flex justify-between gap-3", compact ? "items-center" : "items-start")}>
                {available ? (
                    <Link href={hrefFor(tool.href)} className={cn("min-w-0", compact && "flex-1")}>
                        {title}
                    </Link>
                ) : (
                    title
                )}
                <div className="flex shrink-0 items-center gap-1">
                    <FavoriteToggle
                        size="card"
                        name={toolName(tool)}
                        isFavorite={isFavorite}
                        onToggle={() => onToggleFavorite(tool.id, !isFavorite)}
                    />
                    {tool.isNew ? (
                        <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-background">
                            {t("nav.new")}
                        </span>
                    ) : tool.status !== "Available" ? (
                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {tool.status}
                        </span>
                    ) : null}
                </div>
            </div>
            {compact ? null : available ? (
                <Link href={hrefFor(tool.href)} className="flex flex-1 flex-col">
                    {details}
                </Link>
            ) : (
                details
            )}
        </div>
    );
});
