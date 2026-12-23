"use client";

import { createElement, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchOperations } from "@/lib/pdf/operation-search";
import { PDF_GROUPS, type PdfOperation } from "@/lib/pdf/operations";
import { cn } from "@/lib/utils";
import { toolIcon } from "./tool-icons";

/** Search and category filter over every PDF tool. Typing shows only the tools that match. */
export function ToolBrowser({ wide = false, only, onChoose }: { wide?: boolean; only?: (op: PdfOperation) => boolean; onChoose: (op: PdfOperation) => void }) {
    const [query, setQuery] = useState("");
    const [group, setGroup] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const list = useRef<HTMLDivElement>(null);
    const searching = query.trim() !== "";
    const matches = only ? searchOperations(query).filter(only) : searchOperations(query);
    const sections = searching
        ? [{ title: `${matches.length} ${matches.length === 1 ? "tool" : "tools"}`, tools: matches }]
        : PDF_GROUPS.filter((g) => !group || g === group).map((g) => ({ title: g, tools: matches.filter((op) => op.group === g) })).filter((s) => s.tools.length);

    useEffect(() => {
        const focus = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
            e.preventDefault();
            input.current?.focus();
        };
        window.addEventListener("keydown", focus);
        return () => window.removeEventListener("keydown", focus);
    }, []);

    const walk = (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const buttons = [...(list.current?.querySelectorAll("button") ?? [])];
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1);
        e.preventDefault();
        if (at < 0) input.current?.focus();
        else buttons[Math.min(at, buttons.length - 1)]?.focus();
    };

    return (
        <div onKeyDown={walk}>
            <div className="sticky top-0 z-10 space-y-3 bg-background pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        ref={input}
                        type="text"
                        role="searchbox"
                        value={query}
                        placeholder="Search PDF tools"
                        aria-label="Search PDF tools"
                        autoComplete="off"
                        className="h-10 px-9"
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Escape") setQuery("");
                            if (e.key === "Enter" && searching && matches[0]) onChoose(matches[0]);
                        }}
                    />
                    {searching ? (
                        <button
                            type="button"
                            aria-label="Clear search"
                            className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => {
                                setQuery("");
                                input.current?.focus();
                            }}
                        >
                            <X className="size-4" />
                        </button>
                    ) : (
                        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 text-xs text-muted-foreground lg:block">/</kbd>
                    )}
                </div>
                {searching ? null : (
                    <div className="flex flex-wrap gap-1" role="group" aria-label="Tool categories">
                        {[null, ...PDF_GROUPS].map((g) => (
                            <button
                                key={g ?? "all"}
                                type="button"
                                aria-pressed={group === g}
                                onClick={() => setGroup(g)}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                                    group === g && "bg-accent text-foreground",
                                )}
                            >
                                {g ?? "All"}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div ref={list} className="space-y-6">
                {matches.length ? sections.map((section) => (
                    <section key={section.title} aria-label={section.title}>
                        <h2 className="mb-1.5 text-xs font-medium text-muted-foreground" aria-live={searching ? "polite" : undefined}>{section.title}</h2>
                        <ul className={cn("grid gap-0.5", wide && "gap-2 sm:grid-cols-2 lg:grid-cols-3")}>
                            {section.tools.map((op) => (
                                <li key={op.id}>
                                    <button
                                        type="button"
                                        data-tool={op.id}
                                        onClick={() => onChoose(op)}
                                        className={cn(
                                            "group flex h-full w-full items-start gap-3 rounded-lg p-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                                            wide && "border bg-card p-3 hover:border-foreground/25",
                                        )}
                                    >
                                        <span className="grid size-8 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground transition-colors group-hover:text-foreground">
                                            {createElement(toolIcon(op.id), { className: "size-4", "aria-hidden": true })}
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-sm font-medium">{op.name}</span>
                                            <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{op.description}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )) : (
                    <p className="py-6 text-sm text-muted-foreground">No PDF tool matches “{query.trim()}”. Try a word such as merge, sign or compress.</p>
                )}
            </div>
        </div>
    );
}
