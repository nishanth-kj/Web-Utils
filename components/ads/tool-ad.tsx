"use client";

import { useSyncExternalStore } from "react";
import { AdSlot } from "@/components/ads/ad-slot";
import { ToolSideAd } from "@/components/ads/tool-side-ad";
import { isRailShowing, subscribeRail } from "@/lib/ads/rail-state";

/** Wide enough for the ~760px horizontal banner at the bottom without crowding the tool. */
const SIDE_AD_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
    const mql = window.matchMedia(SIDE_AD_QUERY);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
}

/**
 * Ads in the help below a tool. Each is AdSense, or an Adsterra banner in the widest
 * size that fits while AdSense has nothing to show.
 * - `place="steps"`: after the instructions. Wide screens also get the slide-in banner at
 *   the bottom right, unless the rail beside a centered tool already shows an ad.
 * - `place="end"`: after the questions, for help long enough to keep the two well apart.
 * - `adsenseOnly`: no Adsterra at all. Its frame shares the page's origin, so keep it off
 *   pages that hold private documents.
 */
export function ToolAd({ place = "steps", adsenseOnly = false }: { place?: "steps" | "end"; adsenseOnly?: boolean }) {
    const wide = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(SIDE_AD_QUERY).matches,
        () => null,
    );
    const railShowing = useSyncExternalStore(subscribeRail, isRailShowing, () => false);
    if (wide === null) return null;
    return (
        <>
            <AdSlot adsterraFallback={!adsenseOnly} minHeight={wide ? 90 : 250} />
            {place === "steps" && wide && !adsenseOnly && !railShowing ? <ToolSideAd /> : null}
        </>
    );
}
