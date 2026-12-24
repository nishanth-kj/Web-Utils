import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adRegionFor, HEALTH_TOOL_PATHS, isHealthToolPath, OPT_OUT_AD_COUNTRIES, parseTraceCountry } from "@/lib/ads/ad-region";
import { TOOLBOX_CATALOG } from "@/lib/catalog/categories";

const CONSENT_REQUIRED = (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH"
).split(" ");

describe("ad region", () => {
    it("never shows ads before consent in the EEA, UK or Switzerland", () => {
        for (const country of CONSENT_REQUIRED) {
            expect(OPT_OUT_AD_COUNTRIES.has(country), country).toBe(false);
            expect(adRegionFor(country, false), country).toBe("opt-in");
        }
    });

    it("asks first when the country is unknown, unlisted or an anonymising network", () => {
        for (const country of [null, "", "XX", "T1", "IN", "AU", "CA"]) expect(adRegionFor(country, false)).toBe("opt-in");
    });

    it("allows opt-out in listed countries unless the browser sends Global Privacy Control", () => {
        expect(adRegionFor("US", false)).toBe("opt-out");
        expect(adRegionFor("NZ", false)).toBe("opt-out");
        expect(adRegionFor("US", true)).toBe("opt-in");
    });

    it("reads the country from Cloudflare's trace response", () => {
        expect(parseTraceCountry("fl=1\nh=webutils.site\nloc=US\ntls=TLSv1.3\n")).toBe("US");
        expect(parseTraceCountry("colo=FRA\r\nloc=DE\r\n")).toBe("DE");
        expect(parseTraceCountry("<!DOCTYPE html><p>loc=US</p>")).toBeNull();
        expect(parseTraceCountry("")).toBeNull();
    });

    it("recognises health tools, translated ones too, and lists only real tools", () => {
        expect(isHealthToolPath("/health-calculators")).toBe(true);
        expect(isHealthToolPath("/health-calculators/")).toBe(true);
        expect(isHealthToolPath("/es/health-calculators")).toBe(true);
        expect(isHealthToolPath("/word-counter")).toBe(false);
        expect(isHealthToolPath("/")).toBe(false);
        const slugs = new Set(TOOLBOX_CATALOG.map((entry) => `/${entry.slug}`));
        expect([...HEALTH_TOOL_PATHS].filter((path) => !slugs.has(path))).toEqual([]);
    });

    it("names every opt-out country on the privacy page", () => {
        const privacy = readFileSync(join(process.cwd(), "app/privacy/page.tsx"), "utf8");
        const names = new Intl.DisplayNames(["en"], { type: "region" });
        for (const country of OPT_OUT_AD_COUNTRIES) expect(privacy).toContain(names.of(country));
    });
});

function memoryStorage() {
    const data = new Map<string, string>();
    return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
    };
}

/** A fresh copy of the module, as on a page load, for a visitor in `country`. */
async function visit(country: string | null, { gpc = false, stored }: { gpc?: boolean; stored?: string } = {}) {
    vi.resetModules();
    const page = Object.assign(new EventTarget(), {
        localStorage: memoryStorage(),
        sessionStorage: memoryStorage(),
        dataLayer: [] as unknown[],
    });
    if (stored) page.localStorage.setItem("cookie-consent", stored);
    const fetchTrace = vi.fn(async () => {
        if (country === null) throw new TypeError("offline");
        return new Response(`loc=${country}\n`);
    });
    vi.stubGlobal("window", page);
    vi.stubGlobal("navigator", { globalPrivacyControl: gpc });
    vi.stubGlobal("fetch", fetchTrace);
    const consent = await import("@/lib/ads/consent");
    const onChange = vi.fn();
    consent.subscribeConsent(onChange);
    const before = consent.googleAdsAllowed("/word-counter");
    if (!stored) await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
    const lastUpdate = () => (page.dataLayer.at(-1) as IArguments | undefined)?.[2] as Record<string, string> | undefined;
    return { consent, before, fetchTrace, lastUpdate };
}

describe("consent", () => {
    beforeEach(() => vi.unstubAllGlobals());
    afterEach(() => vi.unstubAllGlobals());

    it("US: Google ads only, after the country is known and before any choice", async () => {
        const { consent, before, lastUpdate } = await visit("US");
        expect(before).toBe(false);
        expect(consent.googleAdsAllowed("/word-counter")).toBe(true);
        expect(consent.googleAdsAllowed("/health-calculators")).toBe(false);
        expect(consent.hasAccepted()).toBe(false);
        expect(consent.consentBanner()).toBe("ads-on");
        expect(lastUpdate()).toMatchObject({ ad_storage: "granted", analytics_storage: "denied" });
    });

    it("US: Decline turns ads off, and reopening the banner does not turn them back on", async () => {
        const { consent, lastUpdate } = await visit("US");
        consent.setStoredConsent("declined");
        expect(consent.googleAdsAllowed("/word-counter")).toBe(false);
        expect(lastUpdate()).toMatchObject({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
        expect(consent.consentBanner()).toBeNull();
        consent.reopenConsentBanner();
        expect(consent.consentBanner()).toBe("ask");
        expect(consent.googleAdsAllowed("/word-counter")).toBe(false);
        consent.setStoredConsent("accepted");
        expect(consent.googleAdsAllowed("/health-calculators")).toBe(true);
        expect(consent.hasAccepted()).toBe(true);
        expect(consent.consentBanner()).toBeNull();
    });

    it.each([["DE", false], ["IN", false], [null, false], ["US", true]] as const)(
        "country %s, GPC %s: nothing loads until Accept",
        async (country, gpc) => {
            const { consent, lastUpdate } = await visit(country, { gpc });
            expect(consent.googleAdsAllowed("/word-counter")).toBe(false);
            expect(consent.hasAccepted()).toBe(false);
            expect(consent.consentBanner()).toBe("ask");
            expect(lastUpdate()).toBeUndefined();
            consent.setStoredConsent("accepted");
            expect(consent.googleAdsAllowed("/word-counter")).toBe(true);
        },
    );

    it("does not look up the country once a choice is stored", async () => {
        const { consent, fetchTrace } = await visit("US", { stored: "declined" });
        expect(fetchTrace).not.toHaveBeenCalled();
        expect(consent.googleAdsAllowed("/word-counter")).toBe(false);
    });
});
