import type { CatalogCategoryId } from "@/lib/catalog/categories";
import suites from "@/lib/constants/tool-suites.json";

/**
 * Pages that hold several related tools. Each tool used to have its own page; its old address
 * redirects to `/<suite>?tool=<id>` (public/_redirects). To add a tool, add it here and to the
 * suite's `_components/panels.ts`.
 */
export interface SuiteTool {
    id: string;
    name: string;
    description: string;
    /** The tool fills a fixed-height box (split panes) instead of growing with its content. */
    fullHeight?: boolean;
    /** Set when the tool belongs to another category than its suite. */
    category?: CatalogCategoryId;
}

export interface ToolSuite {
    slug: string;
    name: string;
    description: string;
    category: CatalogCategoryId;
    /** Keep the typed text when switching tools. */
    sharesText: boolean;
    tools: SuiteTool[];
}

export const TOOL_SUITES = suites as ToolSuite[];

const SUITE_BY_TOOL = new Map(TOOL_SUITES.flatMap((suite) => suite.tools.map((tool) => [tool.id, suite] as const)));

export function toolSuite(slug: string): ToolSuite {
    const suite = TOOL_SUITES.find((entry) => entry.slug === slug);
    if (!suite) throw new Error(`Unknown tool suite: ${slug}`);
    return suite;
}

/** The suite a tool belongs to, or undefined when the tool has its own page. */
export function suiteForTool(id: string): ToolSuite | undefined {
    return SUITE_BY_TOOL.get(id);
}

/** A suite tool's own category. */
export function suiteToolCategory(id: string): CatalogCategoryId | undefined {
    const suite = SUITE_BY_TOOL.get(id);
    return suite?.tools.find((tool) => tool.id === id)?.category ?? suite?.category;
}

export function suiteToolHref(slug: string, id: string): string {
    return `/${slug}?tool=${id}`;
}

/** Tools whose name, description or id contains every word of the query. */
export function searchSuiteTools(suite: ToolSuite, query: string): SuiteTool[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return suite.tools.filter((tool) => {
        const text = `${tool.name} ${tool.id} ${tool.description}`.toLowerCase();
        return words.every((word) => text.includes(word));
    });
}
