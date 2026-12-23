import { describe, expect, it } from "vitest";
import { createUuids, formatUuid, MAX_UUIDS } from "@/lib/uuid";

const SHAPE = (version: number) => new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-${version}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`);

describe("createUuids", () => {
    it("makes valid, unique version 4 values", () => {
        const list = createUuids("v4", 500);
        expect(new Set(list).size).toBe(500);
        for (const value of list) expect(value).toMatch(SHAPE(4));
    });

    it("makes version 7 values that hold the time and sort in order", () => {
        const now = Date.UTC(2026, 11, 24);
        const list = createUuids("v7", 1000, now);
        expect([...list].sort()).toEqual(list);
        for (const value of list) {
            expect(value).toMatch(SHAPE(7));
            expect(parseInt(value.replace(/-/g, "").slice(0, 12), 16)).toBe(now);
        }
    });

    it("keeps the amount in range", () => {
        expect(createUuids("v4", 0)).toHaveLength(1);
        expect(createUuids("v4", Number.NaN)).toHaveLength(1);
        expect(createUuids("v4", 1e9)).toHaveLength(MAX_UUIDS);
    });
});

describe("formatUuid", () => {
    it("applies each option", () => {
        const value = "0190b6f2-7c1a-7000-8000-0123456789ab";
        expect(formatUuid(value, { uppercase: false, hyphens: true, braces: false })).toBe(value);
        expect(formatUuid(value, { uppercase: true, hyphens: false, braces: true })).toBe("{0190B6F27C1A700080000123456789AB}");
    });
});
