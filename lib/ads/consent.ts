import { adRegionFor, isHealthToolPath, parseTraceCountry, type AdRegion } from "@/lib/ads/ad-region";

export type ConsentValue = "accepted" | "declined";

const STORAGE_KEY = "cookie-consent";
const COUNTRY_KEY = "visitor-country";
const COUNTRY_TIMEOUT_MS = 3000;
const CONSENT_CHANGE_EVENT = "cookie-consent-changed";

const GRANTED = { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" } as const;
/** Opt-out countries before any choice: Google ads only, never analytics. */
const ADS_ONLY = { ...GRANTED, analytics_storage: "denied" } as const;
const DENIED = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" } as const;

/**
 * Google Consent Mode v2 defaults, inlined in <head> by the root layout so they run before any
 * Google tag. Everything starts denied; a visitor who accepted on an earlier visit is granted
 * straight away. Google requires Consent Mode v2 signals for EEA/UK traffic.
 */
export const CONSENT_MODE_DEFAULTS_SCRIPT =
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
    `gtag('consent','default',${JSON.stringify({ ...DENIED, wait_for_update: 500 })});` +
    `try{if(localStorage.getItem('${STORAGE_KEY}')==='accepted')gtag('consent','update',${JSON.stringify(GRANTED)});}catch(e){}`;

declare global {
    interface Window {
        dataLayer?: unknown[];
    }
}

/** Sends a Consent Mode v2 update (Google tags read it from the dataLayer). */
function updateConsentMode(state: typeof GRANTED | typeof ADS_ONLY | typeof DENIED) {
    window.dataLayer = window.dataLayer || [];
    // gtag() pushes its `arguments` object, which is what Google tags expect in the dataLayer.
    // The rest parameter only types the call; gtag() must push `arguments` itself.
    // eslint-disable-next-line prefer-rest-params, @typescript-eslint/no-unused-vars
    const gtag = function (..._args: unknown[]) { window.dataLayer!.push(arguments); };
    gtag("consent", "update", state);
}

export function getStoredConsent(): ConsentValue | null {
    if (typeof window === "undefined") return null;
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "accepted" || value === "declined" ? value : null;
}

/** null until the visitor's country is known. Only looked up while no choice is stored. */
let adRegion: AdRegion | null = null;
let regionLookup: Promise<void> | null = null;
/** The visitor reopened the banner from "Cookie settings"; their earlier choice stands until they pick again. */
let bannerReopened = false;

function notify() {
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

async function visitorCountry(): Promise<string | null> {
    try {
        const cached = window.sessionStorage.getItem(COUNTRY_KEY);
        if (cached) return cached;
        // Answered by Cloudflare itself on the live site, so no server or extra third party is involved.
        const response = await fetch("/cdn-cgi/trace", { cache: "no-store", signal: AbortSignal.timeout(COUNTRY_TIMEOUT_MS) });
        const country = response.ok ? parseTraceCountry(await response.text()) : null;
        if (country) window.sessionStorage.setItem(COUNTRY_KEY, country);
        return country;
    } catch {
        return null; // Offline, blocked or slow: treated as a country that needs "Accept".
    }
}

function lookUpAdRegion() {
    if (regionLookup || getStoredConsent() !== null) return;
    regionLookup = visitorCountry().then((country) => {
        const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
        adRegion = adRegionFor(country, gpc);
        // Before notify(), so Google has the consent state when ad requests are unpaused.
        if (adRegion === "opt-out" && getStoredConsent() === null) updateConsentMode(ADS_ONLY);
        notify();
    });
}

/** Subscribes to anything that changes what may load. Starts the country lookup if it is needed. */
export function subscribeConsent(callback: () => void) {
    window.addEventListener(CONSENT_CHANGE_EVENT, callback);
    window.addEventListener("storage", callback);
    lookUpAdRegion();
    return () => {
        window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
        window.removeEventListener("storage", callback);
    };
}

/** Analytics and Adsterra: only after "Accept", in every country. */
export function hasAccepted(): boolean {
    return getStoredConsent() === "accepted";
}

/** Google ads: after "Accept", or before any choice in an opt-out country (never on health tools). */
export function googleAdsAllowed(pathname: string): boolean {
    const stored = getStoredConsent();
    if (stored !== null) return stored === "accepted";
    return adRegion === "opt-out" && !isHealthToolPath(pathname);
}

/** Which banner to show. Nothing until the country is known, so its text never changes on screen. */
export function consentBanner(): "ask" | "ads-on" | null {
    if (getStoredConsent() !== null) return bannerReopened ? "ask" : null;
    if (adRegion === null) return null;
    return adRegion === "opt-out" ? "ads-on" : "ask";
}

export function setStoredConsent(value: ConsentValue) {
    window.localStorage.setItem(STORAGE_KEY, value);
    bannerReopened = false;
    updateConsentMode(value === "accepted" ? GRANTED : DENIED);
    notify();
}

/**
 * Reopens the banner so the visitor can change an earlier decision. The stored choice is kept
 * meanwhile: clearing it would switch ads back on for someone who declined in an opt-out country.
 */
export function reopenConsentBanner() {
    bannerReopened = true;
    notify();
}
