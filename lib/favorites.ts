import { suiteForTool } from "@/lib/catalog/tool-suites";

export const FAVORITES_STORAGE_KEY = "wu-favorites";
export const FAVORITES_EVENT = "wu-favorites";

/** A favorite saved before its tool moved into a suite now points to the suite. */
function currentFavoriteId(id: string): string {
    const suite = id.startsWith("catalog-") ? suiteForTool(id.slice("catalog-".length)) : undefined;
    return suite ? `catalog-${suite.slug}` : id;
}

export function parseFavorites(raw: string | null, knownIds: Iterable<string>): string[] {
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const allowed = new Set(knownIds);
        const seen = new Set<string>();
        const ids: string[] = [];
        for (const saved of parsed) {
            if (typeof saved !== "string") continue;
            const value = currentFavoriteId(saved);
            if (!allowed.has(value) || seen.has(value)) continue;
            seen.add(value);
            ids.push(value);
        }
        return ids;
    } catch {
        return [];
    }
}

export function toggleFavoriteId(ids: string[], id: string): string[] {
    return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

export function readFavorites(knownIds: Iterable<string>): string[] {
    if (typeof window === "undefined") return [];
    return parseFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY), knownIds);
}

export function writeFavorites(ids: string[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(FAVORITES_EVENT));
}
