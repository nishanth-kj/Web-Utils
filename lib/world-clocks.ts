/** The clocks on the home page. A `null` zone means the visitor's own time. */
export interface WorldClocks {
    main: string | null;
    extra: string[];
}

export const WORLD_CLOCKS_KEY = "home-clocks";
export const MAX_EXTRA_CLOCKS = 5;

export function isTimeZone(zone: unknown): zone is string {
    if (typeof zone !== "string" || !zone) return false;
    try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
    } catch {
        return false;
    }
}

export function parseWorldClocks(saved: string | null): WorldClocks {
    try {
        const { main, extra } = JSON.parse(saved ?? "{}") as Partial<Record<keyof WorldClocks, unknown>>;
        return {
            main: isTimeZone(main) ? main : null,
            extra: Array.isArray(extra) ? [...new Set(extra.filter(isTimeZone))].slice(0, MAX_EXTRA_CLOCKS) : [],
        };
    } catch {
        return { main: null, extra: [] };
    }
}

/** "America/Argentina/Buenos_Aires" becomes "Buenos Aires". */
export function zoneCity(zone: string): string {
    return (zone.split("/").at(-1) ?? zone).replaceAll("_", " ");
}

export function zoneOffset(zone: string, at: number): string {
    return new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(at).find((part) => part.type === "timeZoneName")?.value ?? "";
}

export function allTimeZones(): string[] {
    const zones = Intl.supportedValuesOf("timeZone");
    return zones.includes("UTC") ? zones : ["UTC", ...zones];
}
