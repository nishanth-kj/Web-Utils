"use client";

import { useSyncExternalStore } from "react";
import { AdSlot } from "@/components/ads/ad-slot";

/** Wide enough for the ~760px horizontal banner at the bottom without crowding the tool. */
const WIDE_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
    const mql = window.matchMedia(WIDE_QUERY);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
}

/**
 * Ads in the help below a tool. Each is AdSense, or an Adsterra banner in the widest
 * size that fits while AdSense has nothing to show.
 * `adsenseOnly`: no Adsterra at all. Its frame shares the page's origin, so keep it off
 * pages that hold private documents.
 */
export function ToolAd({ adsenseOnly = false }: { adsenseOnly?: boolean }) {
    const wide = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(WIDE_QUERY).matches,
        () => null,
    );
    if (wide === null) return null;
    return <AdSlot adsterraFallback={!adsenseOnly} minHeight={wide ? 90 : 250} />;
}
