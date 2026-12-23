export const RECENT_TOOLS_KEY = "recent-tools";
export const MAX_RECENT_TOOLS = 6;

/** Tool paths, newest first. Anything unreadable counts as an empty list. */
export function parseRecentTools(saved: string | null): string[] {
    try {
        const list: unknown = JSON.parse(saved ?? "[]");
        return Array.isArray(list) ? list.filter((path): path is string => typeof path === "string").slice(0, MAX_RECENT_TOOLS) : [];
    } catch {
        return [];
    }
}

export function addRecentTool(list: readonly string[], path: string): string[] {
    return [path, ...list.filter((other) => other !== path)].slice(0, MAX_RECENT_TOOLS);
}
