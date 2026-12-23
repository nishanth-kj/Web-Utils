"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { googleAdsAllowed, hasAccepted, subscribeConsent } from "@/lib/ads/consent";

const onServer = () => false;

// Analytics and Adsterra must not load until the visitor accepts the cookie banner —
// otherwise the banner is just a notice with no effect, which is the exact
// mismatch this component exists to close.
export function ConsentGate({ children }: { children: React.ReactNode }) {
    const accepted = useSyncExternalStore(subscribeConsent, hasAccepted, onServer);

    if (!accepted) return null;
    return <>{children}</>;
}

/** For Google ads only: also opens before a choice in opt-out countries (lib/ads/ad-region.ts). */
export function GoogleAdsGate({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const allowed = useSyncExternalStore(subscribeConsent, () => googleAdsAllowed(pathname), onServer);

    if (!allowed) return null;
    return <>{children}</>;
}
