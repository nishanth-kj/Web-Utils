import { useSyncExternalStore } from "react";

/** Marks the page while a tool fills the screen; app/globals.css hides everything else. */
const ATTRIBUTE = "data-full-screen";
const listeners = new Set<() => void>();

const isOn = () => document.documentElement.hasAttribute(ATTRIBUTE);

function set(on: boolean) {
    if (on === isOn()) return;
    document.documentElement.toggleAttribute(ATTRIBUTE, on);
    for (const listener of listeners) listener();
}

// The browser's own way out (Esc, F11, a swipe) ends it here too.
const onChange = () => void (document.fullscreenElement || set(false));

function subscribe(listener: () => void) {
    if (!listeners.size) document.addEventListener("fullscreenchange", onChange);
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (!listeners.size) document.removeEventListener("fullscreenchange", onChange);
    };
}

type KeyboardLock = { lock?: (keys: string[]) => Promise<void> };

async function enter() {
    set(true);
    try {
        // The whole page, not just the tool: menus and messages are drawn outside the tool.
        await document.documentElement.requestFullscreen();
        // Where supported, Esc keeps working inside the tool; holding it leaves full screen.
        await (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.lock?.(["Escape"]);
    } catch {
        // iPhones have no full-screen mode for pages. The tool still fills the window.
    }
}

export function exitFullScreen() {
    set(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

export function useFullScreen() {
    const on = useSyncExternalStore(subscribe, isOn, () => false);
    return { on, toggle: () => (on ? exitFullScreen() : void enter()) };
}
