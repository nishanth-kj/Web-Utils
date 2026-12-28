"use client";

import { useEffect, useId, useMemo, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, History, Search, X } from "lucide-react";
import { useI18n } from "@/components/layout/locale-provider";
import { Input } from "@/components/ui/input";
import { useRecentTools } from "@/hooks/use-recent-tools";
import { useToolSearch, type ToolHit } from "@/hooks/use-tool-search";
import { LISTED_TOOLS, POPULAR_TOOL_PATHS } from "@/lib/constants/tools";
import { cn } from "@/lib/utils";

const MAX_HITS = 7;

/** The home page's search box: types examples while idle, lists recently used tools when opened, and suggests tools while typing. */
export function HomeSearch({ value, onChange, inputRef }: { value: string; onChange: (value: string) => void; inputRef: RefObject<HTMLInputElement | null> }) {
    const { t, toolName, hrefFor } = useI18n();
    const router = useRouter();
    const search = useToolSearch();
    const { recentTools } = useRecentTools();
    const listId = useId();
    const [focused, setFocused] = useState(false);
    const [closed, setClosed] = useState(false);
    const [active, setActive] = useState(0);
    const query = value.trim();

    const examples = useMemo(() => POPULAR_TOOL_PATHS.flatMap((href) => LISTED_TOOLS.find((tool) => tool.href === href) ?? []), []);
    const hits = useMemo<ToolHit[]>(() => {
        if (query) return search(query, MAX_HITS);
        return recentTools.map((tool) => ({ id: tool.id, name: toolName(tool), href: hrefFor(tool.href), icon: tool.icon, tool, pageId: tool.id }));
    }, [query, search, recentTools, toolName, hrefFor]);
    const open = focused && !closed && hits.length > 0;

    // The placeholder types tool names. It is set directly so the page doesn't re-render for each letter.
    useEffect(() => {
        const input = inputRef.current;
        const idle = t("nav.search");
        if (!input || focused || value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const names = examples.map((tool) => toolName(tool));
        let word = 0;
        let length = 0;
        let removing = false;
        let timer = window.setTimeout(function step() {
            const name = [...names[word]];
            length += removing ? -1 : 1;
            input.placeholder = `${name.slice(0, Math.max(0, length)).join("")}|`;
            let wait = removing ? 28 : 75;
            if (!removing && length >= name.length) [removing, wait] = [true, 1700];
            else if (removing && length <= 0) [removing, word, wait] = [false, (word + 1) % names.length, 350];
            timer = window.setTimeout(step, wait);
        }, 2200);
        return () => {
            window.clearTimeout(timer);
            input.placeholder = idle;
        };
    }, [focused, value, inputRef, examples, t, toolName]);

    // "/" jumps to the search box, unless the visitor is typing somewhere else.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
            if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
            e.preventDefault();
            inputRef.current?.focus();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [inputRef]);

    const go = (hit: ToolHit | undefined) => {
        if (!hit) return;
        setClosed(true);
        router.push(hit.href);
    };

    return (
        <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                ref={inputRef}
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open ? `${listId}-${active}` : undefined}
                aria-label={t("nav.search")}
                aria-keyshortcuts="/"
                autoComplete="off"
                spellCheck={false}
                placeholder={t("nav.search")}
                className="h-12 rounded-xl border-border bg-background/50 pl-10 pr-11 text-base shadow-none dark:bg-background/50 md:text-[15px]"
                value={value}
                onFocus={() => {
                    setFocused(true);
                    setClosed(false);
                }}
                onBlur={() => setFocused(false)}
                onChange={(e) => {
                    onChange(e.target.value);
                    setActive(0);
                    setClosed(false);
                }}
                onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === "Escape" && open) {
                        e.preventDefault();
                        setClosed(true);
                    } else if (hits.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                        e.preventDefault();
                        if (open) setActive((active + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
                        else setClosed(false);
                    } else if (e.key === "Enter" && open) {
                        e.preventDefault();
                        go(hits[active]);
                    }
                }}
            />
            {value ? (
                <button
                    type="button"
                    aria-label={t("home.recentClear")}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                        onChange("");
                        setActive(0);
                    }}
                    className="absolute right-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                >
                    <X className="size-4" />
                </button>
            ) : focused ? null : (
                <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 z-10 hidden h-6 min-w-6 -translate-y-1/2 place-items-center rounded-md border bg-muted px-1.5 font-mono text-xs text-muted-foreground sm:grid">/</kbd>
            )}
            <ul id={listId} role="listbox" aria-label={t("nav.search")} hidden={!open} className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl">
                {hits.map((hit, i) => {
                    const Icon = hit.icon;
                    return (
                        <li
                            key={hit.id}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            onMouseEnter={() => setActive(i)}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => go(hit)}
                            className={cn("flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm", i === active && "bg-accent text-accent-foreground")}
                        >
                            {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
                            <span className="truncate font-medium">{hit.name}</span>
                            {hit.group ? <span className="truncate text-xs text-muted-foreground">{hit.group}</span> : null}
                            <span className="ml-auto shrink-0 text-muted-foreground" aria-hidden>
                                {i === active ? <CornerDownLeft className="size-3.5" /> : !query ? <History className="size-3.5" /> : null}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
