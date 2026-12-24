"use client";

import { useEffect } from "react";
import { GoogleAdsGate } from "@/components/consent/consent-gate";
import { useAdsAllowed } from "@/hooks/use-ads-allowed";

function UnpauseAds() {
    useEffect(() => {
        const queue = (window.adsbygoogle = window.adsbygoogle || []);
        queue.pauseAdRequests = 0;
        // Opting out, or opening a page that may not show ads, pauses requests again.
        return () => {
            if (window.adsbygoogle) window.adsbygoogle.pauseAdRequests = 1;
        };
    }, []);
    return null;
}

export function AdsScript() {
    if (!useAdsAllowed()) return null;
    return (
        <GoogleAdsGate>
            <UnpauseAds />
        </GoogleAdsGate>
    );
}
