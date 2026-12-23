/**
 * What the page is already showing, so the floating bottom-right banner stays out of the way:
 * a fixed ad beside or under the tool, or an in-page ad that is on screen right now.
 * Counts each, since a page can hold more than one.
 */
function createCounter() {
    let count = 0;
    const listeners = new Set<() => void>();
    return {
        set(on: boolean): void {
            count = Math.max(0, count + (on ? 1 : -1));
            for (const listener of listeners) listener();
        },
        isOn: (): boolean => count > 0,
        subscribe(listener: () => void): () => void {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

const rail = createCounter();
const inPage = createCounter();

export const setRailShowing = rail.set;
export const isRailShowing = rail.isOn;
export const subscribeRail = rail.subscribe;

export const setInPageAdVisible = inPage.set;
export const isInPageAdVisible = inPage.isOn;
export const subscribeInPageAd = inPage.subscribe;
