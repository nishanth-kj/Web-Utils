import { describe, expect, it, vi } from "vitest";
import { isInPageAdVisible, isRailShowing, setInPageAdVisible, setRailShowing, subscribeRail } from "@/lib/ads/rail-state";

describe("rail-state", () => {
    it("reports a rail as showing until every rail that turned on turns off", () => {
        const listener = vi.fn();
        const unsubscribe = subscribeRail(listener);
        expect(isRailShowing()).toBe(false);
        setRailShowing(true);
        setRailShowing(true);
        setRailShowing(false);
        expect(isRailShowing()).toBe(true);
        setRailShowing(false);
        expect(isRailShowing()).toBe(false);
        expect(listener).toHaveBeenCalledTimes(4);
        unsubscribe();
        setRailShowing(false);
        expect(isRailShowing()).toBe(false);
        expect(listener).toHaveBeenCalledTimes(4);
    });
});

describe("in-page ads", () => {
    it("are counted apart from the rail", () => {
        setInPageAdVisible(true);
        expect(isInPageAdVisible()).toBe(true);
        expect(isRailShowing()).toBe(false);
        setInPageAdVisible(false);
        expect(isInPageAdVisible()).toBe(false);
    });
});
