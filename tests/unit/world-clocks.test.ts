import { describe, expect, it } from "vitest";
import { allTimeZones, MAX_EXTRA_CLOCKS, parseWorldClocks, zoneCity, zoneOffset } from "@/lib/world-clocks";

describe("world clocks", () => {
    it("uses local time until something valid is saved", () => {
        const empty = { main: null, extra: [] };
        expect(parseWorldClocks(null)).toEqual(empty);
        expect(parseWorldClocks("{broken")).toEqual(empty);
        expect(parseWorldClocks("null")).toEqual(empty);
        expect(parseWorldClocks('{"main":"Mars/Base","extra":["Asia/Tokyo","Asia/Tokyo",7,"Nope"]}')).toEqual({ main: null, extra: ["Asia/Tokyo"] });
        expect(parseWorldClocks(JSON.stringify({ main: "UTC", extra: allTimeZones().slice(0, 20) })).extra).toHaveLength(MAX_EXTRA_CLOCKS);
    });

    it("names zones and gives their offset, summer time included", () => {
        expect(zoneCity("America/Argentina/Buenos_Aires")).toBe("Buenos Aires");
        expect(zoneOffset("Asia/Kolkata", 0)).toBe("GMT+5:30");
        expect(zoneOffset("Europe/London", Date.UTC(2026, 0, 1))).toMatch(/^GMT(\+0)?$/);
        expect(zoneOffset("Europe/London", Date.UTC(2026, 6, 1))).toBe("GMT+1");
        expect(allTimeZones()).toContain("UTC");
    });
});
