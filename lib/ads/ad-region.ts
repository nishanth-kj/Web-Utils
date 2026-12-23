import { stripLocalePrefix } from "@/lib/i18n/locale-url";

/**
 * Countries where Google ads may show before the visitor chooses, with an opt-out.
 * Every other country, and any visit whose country is unknown, waits for "Accept".
 *
 * Adding a country is a legal decision, not a technical one. Never add the EEA, UK or
 * Switzerland: Google's EU user consent policy requires consent before ads there.
 */
export const OPT_OUT_AD_COUNTRIES: ReadonlySet<string> = new Set([
    "US", // state laws give a right to opt out of targeted ads; several require honouring GPC
    "NZ", // Privacy Act 2020: notice, no consent rule for cookies
]);

/** Pages that say something about a visitor's health. Their ads wait for "Accept" in every country. */
export const HEALTH_TOOL_PATHS: ReadonlySet<string> = new Set([
    "/bmi-calculator",
    "/ideal-weight-calculator",
    "/body-fat-calculator",
    "/calorie-calculator",
    "/due-date-calculator",
    "/sleep-calculator",
    "/hearing-test",
]);

export type AdRegion = "opt-out" | "opt-in";

export function isHealthToolPath(pathname: string): boolean {
    return HEALTH_TOOL_PATHS.has(stripLocalePrefix(pathname).replace(/(.)\/$/, "$1"));
}

/** Reads the country from Cloudflare's /cdn-cgi/trace response ("key=value" lines). */
export function parseTraceCountry(trace: string): string | null {
    return /^loc=([A-Z]{2})\s*$/m.exec(trace)?.[1] ?? null;
}

/** A browser that sends Global Privacy Control has already opted out, so it is asked first. */
export function adRegionFor(country: string | null, globalPrivacyControl: boolean): AdRegion {
    return !globalPrivacyControl && country !== null && OPT_OUT_AD_COUNTRIES.has(country) ? "opt-out" : "opt-in";
}
