"use client";

import { useCallback, useMemo } from "react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/components/layout/locale-provider";
import { TOOL_SUITES, suiteToolHref } from "@/lib/catalog/tool-suites";
import { LISTED_TOOLS, POPULAR_TOOL_PATHS, type Tool } from "@/lib/constants/tools";
import { createSearchIndex, smartSearch } from "@/lib/smart-search";

export interface ToolHit {
    id: string;
    name: string;
    /** The page a tool inside a suite belongs to. */
    group?: string;
    href: string;
    icon?: LucideIcon;
    tool?: Tool;
    /** The listed tool that is, or contains, this one. */
    pageId: string;
}

/** Finds tools by name or purpose, in the current language or English, even with typos. */
export function useToolSearch(): (query: string, limit?: number) => ToolHit[] {
    const { toolName, toolDescription, hrefFor } = useI18n();
    const index = useMemo(
        () =>
            createSearchIndex<ToolHit>([
                ...LISTED_TOOLS.map((tool) => ({
                    value: { id: tool.id, name: toolName(tool), href: hrefFor(tool.href), icon: tool.icon, tool, pageId: tool.id },
                    boost: POPULAR_TOOL_PATHS.includes(tool.href),
                    name: toolName(tool),
                    keywords: `${tool.name} ${tool.href}`,
                    text: `${toolDescription(tool)} ${tool.description} ${TOOL_SUITES.find((suite) => `/${suite.slug}` === tool.href)?.tools.map((inner) => inner.name).join(" ") ?? ""}`,
                })),
                ...TOOL_SUITES.flatMap((suite) => {
                    const page = LISTED_TOOLS.find((tool) => tool.href === `/${suite.slug}`);
                    return suite.tools.map((tool) => ({
                        value: { id: `${suite.slug}/${tool.id}`, name: tool.name, group: suite.name, href: suiteToolHref(suite.slug, tool.id), icon: page?.icon, pageId: page?.id ?? suite.slug },
                        name: tool.name,
                        keywords: tool.id,
                        text: tool.description,
                    }));
                }),
            ]),
        [toolName, toolDescription, hrefFor],
    );
    return useCallback((query, limit) => smartSearch(index, query, limit), [index]);
}
