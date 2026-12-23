"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LISTED_TOOLS } from "@/lib/constants/tools";
import { addRecentTool, parseRecentTools, RECENT_TOOLS_KEY } from "@/lib/recent-tools";

const listeners = new Set<() => void>();

function read(): string | null {
    try {
        return window.localStorage.getItem(RECENT_TOOLS_KEY);
    } catch {
        return null;
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}

function save(list: string[]) {
    try {
        if (list.length) window.localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(list));
        else window.localStorage.removeItem(RECENT_TOOLS_KEY);
    } catch {
        // Storage is off or full: the list is a convenience, so carry on without it.
    }
    listeners.forEach((listener) => listener());
}

/** Remembers the tool at `path` (without a language prefix). Other pages are ignored. */
export function useRecordRecentTool(path: string): void {
    useEffect(() => {
        if (LISTED_TOOLS.some((tool) => tool.href === path)) save(addRecentTool(parseRecentTools(read()), path));
    }, [path]);
}

export function useRecentTools() {
    const saved = useSyncExternalStore(subscribe, read, () => null);
    const recentTools = useMemo(() => parseRecentTools(saved).flatMap((path) => LISTED_TOOLS.find((tool) => tool.href === path) ?? []), [saved]);
    return { recentTools, clearRecentTools: () => save([]) };
}
