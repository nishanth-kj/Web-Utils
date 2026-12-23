"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { AdsterraBanner } from "@/components/ads/adsterra-banner";
import { ConsentGate } from "@/components/consent/consent-gate";
import { ADSTERRA_UNITS } from "@/lib/ads/adsterra";
import { isInPageAdVisible, subscribeInPageAd } from "@/lib/ads/rail-state";
import { cn } from "@/lib/utils";

/** Wait before sliding in, so the ad never appears while the tool is loading. */
const SHOW_DELAY_MS = 2500;

/**
 * Tool pages on wide screens: a horizontal 728x90 banner flush in the
 * bottom-right corner. It slides in from the right once an ad has actually rendered.
 * The label and close button sit in a slim strip at its left, so the banner
 * stays one row tall. It never appears
 * empty and can be closed; closing hides it on this tool only, so it slides
 * in again when another tool is opened. It slides away while an ad in the
 * page is on screen, so it never covers one.
 */
function SideAdCard() {
    const [filled, setFilled] = useState(false);
    const [delayOver, setDelayOver] = useState(false);
    const [closed, setClosed] = useState(false);
    const [gone, setGone] = useState(false);
    const inPageAd = useSyncExternalStore(subscribeInPageAd, isInPageAdVisible, () => false);

    useEffect(() => {
        const timer = window.setTimeout(() => setDelayOver(true), SHOW_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, []);

    if (gone) return null;
    const visible = filled && delayOver && !closed && !inPageAd;

    const close = () => {
        setClosed(true);
        // Unmount once the slide-out (500ms) has finished.
        window.setTimeout(() => setGone(true), 600);
    };

    return (
        <aside
            aria-label="Advertisement"
            aria-hidden={!visible}
            className={cn(
                // m-0: the section around it spaces its children, which would lift this off the edge.
                "fixed bottom-0 right-0 z-40 m-0 flex overflow-hidden rounded-tl-xl border-l border-t bg-card shadow-2xl",
                "transition-[translate,opacity] duration-500 ease-out motion-reduce:transition-none",
                visible ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-[calc(100%+2rem)] opacity-0",
            )}
        >
            <div className="flex w-7 shrink-0 flex-col items-center justify-between border-r py-1">
                <button
                    type="button"
                    onClick={close}
                    aria-label="Close ad"
                    title="Close ad"
                    className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <X className="size-4" />
                </button>
                <p className="rotate-180 text-[9px] font-medium uppercase tracking-wider text-muted-foreground [writing-mode:vertical-rl]">
                    Ad
                </p>
            </div>
            <div style={{ width: ADSTERRA_UNITS.leaderboard.width }}>
                <AdsterraBanner
                    unit={ADSTERRA_UNITS.leaderboard}
                    onFilled={() => setFilled(true)}
                    onEmpty={() => setGone(true)}
                />
            </div>
        </aside>
    );
}

export function ToolSideAd() {
    return (
        <ConsentGate>
            <SideAdCard />
        </ConsentGate>
    );
}
