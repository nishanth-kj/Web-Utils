"use client";

import { useEffect, useRef, useState } from "react";
import { AdBanner } from "@/components/ads/ad-banner";
import { AdsterraBanner } from "@/components/ads/adsterra-banner";
import { ConsentGate, GoogleAdsGate } from "@/components/consent/consent-gate";
import { setInPageAdVisible } from "@/lib/ads/rail-state";
import { cn } from "@/lib/utils";

// The site's AdSense in-feed unit. To use a dedicated unit for a placement
// (e.g. an in-article unit), create it in AdSense and pass its slot id.
export const IN_FEED_AD = {
    slot: "3740953936",
    format: "fluid",
    layoutKey: "-gw-3+1f-3d+2z",
};

/** An ad starts loading this far before it scrolls into view. */
const LOAD_AHEAD = "600px 0px";

interface AdSlotProps {
    slot?: string;
    format?: string;
    layoutKey?: string;
    /** Space reserved before the ad fills, so the page doesn't shift when it does. */
    minHeight?: number;
    className?: string;
    /** Fill with an Adsterra banner when AdSense stays empty (default). */
    adsterraFallback?: boolean;
}

// Ads only render once consent allows them (AdSense: GoogleAdsGate; Adsterra:
// always after "Accept"), are always labelled, and are meant for content
// areas below the tool, never next to its controls.
export function AdSlot(props: AdSlotProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(false);

    // Loaded only when the visitor gets close: an ad nobody scrolls to earns nothing and slows the page.
    useEffect(() => {
        const box = boxRef.current;
        if (!box || near) return;
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), { rootMargin: LOAD_AHEAD });
        observer.observe(box);
        return () => observer.disconnect();
    }, [near]);

    return <div ref={boxRef} className="w-full empty:h-px">{near ? <LoadedSlot {...props} /> : null}</div>;
}

function LoadedSlot({
    slot = IN_FEED_AD.slot,
    format = IN_FEED_AD.format,
    layoutKey = slot === IN_FEED_AD.slot ? IN_FEED_AD.layoutKey : undefined,
    minHeight = 120,
    className,
    adsterraFallback = true,
}: AdSlotProps) {
    // AdSense first. If it stays empty (unfilled, e.g. while the site is under
    // review, or blocked) an Adsterra banner takes the slot; if that is empty
    // too, the whole slot is removed so visitors never see a labelled blank box.
    const [source, setSource] = useState<"adsense" | "adsterra" | "none">("adsense");
    if (source === "none") return null;
    const Gate = source === "adsense" ? GoogleAdsGate : ConsentGate;
    return (
        <Gate>
            <VisibleAd className={className}>
                <div style={{ minHeight }}>
                    {source === "adsense" ? (
                        <AdBanner
                            dataAdSlot={slot}
                            dataAdFormat={format}
                            dataAdLayoutKey={layoutKey}
                            onEmpty={() => setSource(adsterraFallback ? "adsterra" : "none")}
                        />
                    ) : (
                        <AdsterraBanner onEmpty={() => setSource("none")} />
                    )}
                </div>
            </VisibleAd>
        </Gate>
    );
}

/** The labelled box. While it is on screen the floating banner steps aside, so it never covers an ad. */
function VisibleAd({ className, children }: { className?: string; children: React.ReactNode }) {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        const box = ref.current;
        if (!box) return;
        let visible = false;
        const report = (next: boolean) => {
            if (next === visible) return;
            visible = next;
            setInPageAdVisible(next);
        };
        const observer = new IntersectionObserver((entries) => report(entries[entries.length - 1].isIntersecting));
        observer.observe(box);
        return () => {
            observer.disconnect();
            report(false);
        };
    }, []);
    return (
        <aside ref={ref} aria-label="Advertisement" className={cn("w-full", className)}>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Advertisement</p>
            {children}
        </aside>
    );
}
