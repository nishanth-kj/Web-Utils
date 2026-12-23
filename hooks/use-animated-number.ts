"use client";

import { useEffect, useRef, useState } from "react";

/** Counts from the last shown value to the new one. Jumps straight there when motion is reduced. */
export function useAnimatedNumber(target: number, duration = 500): number {
    const [value, setValue] = useState(target);
    const shown = useRef(target);

    useEffect(() => {
        const from = shown.current;
        if (from === target) return;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let frame = 0;
        let start: number | null = null;
        const step = (now: number) => {
            start ??= now;
            const progress = still ? 1 : Math.min(1, (now - start) / duration);
            shown.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
            setValue(shown.current);
            if (progress < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);

    return value;
}
